import { Router } from 'express';
import { readDb } from '../db/store.js';
import { getEffectivePrice, safeTrim } from '../lib/format.js';
import {
  fallbackParsePreferences,
  generateGeminiJson,
  getGeminiClient,
  VALID_CATEGORIES,
  VALID_COLORS,
  VALID_STYLES,
} from '../lib/gemini.js';

const router = Router();

// 1. Gemini Natural-Language Preference Parsing
router.post('/parse-preferences', async (req, res) => {
  const prompt = safeTrim(req.body?.prompt, 600);
  if (!prompt) {
    res.status(400).json({ error: 'Please provide a fashion preference prompt.' });
    return;
  }

  if (!getGeminiClient()) {
    res.json({
      source: 'fallback',
      criteria: fallbackParsePreferences(prompt),
    });
    return;
  }

  try {
    const parsed = await generateGeminiJson<{
      categories?: string[];
      styles?: string[];
      colors?: string[];
      minBudget?: number;
      maxBudget?: number;
      keywords?: string[];
      occasion?: string;
      summary?: string;
    }>(
      'You are VESTRA Intelligence preference parser. Convert a shopper natural-language fashion request into strict JSON search criteria using only the allowed categories, styles, and colors. Return valid JSON only.',
      `Customer request: "${prompt}"\nAllowed categories: ${VALID_CATEGORIES.join(', ')}\nAllowed styles: ${VALID_STYLES.join(', ')}\nAllowed colors: ${VALID_COLORS.join(', ')}\nSchema: {"categories": string[], "styles": string[], "colors": string[], "minBudget"?: number, "maxBudget"?: number, "keywords": string[], "occasion"?: string, "summary": string}`
    );

    res.json({
      source: 'gemini',
      criteria: {
        categories: Array.isArray(parsed.categories) ? parsed.categories.filter((c) => VALID_CATEGORIES.includes(c)) : [],
        styles: Array.isArray(parsed.styles) ? parsed.styles.filter((s) => VALID_STYLES.includes(s)) : [],
        colors: Array.isArray(parsed.colors) ? parsed.colors.filter((c) => VALID_COLORS.includes(c)) : [],
        minBudget: typeof parsed.minBudget === 'number' && parsed.minBudget >= 0 ? parsed.minBudget : undefined,
        maxBudget: typeof parsed.maxBudget === 'number' && parsed.maxBudget > 0 ? parsed.maxBudget : undefined,
        keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 8) : [],
        occasion: typeof parsed.occasion === 'string' ? parsed.occasion.slice(0, 80) : undefined,
        summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 240) : 'Tailored style criteria',
      },
    });
  } catch (err) {
    console.error('Gemini parse-preferences fallback:', err instanceof Error ? err.message : err);
    res.json({
      source: 'fallback',
      criteria: fallbackParsePreferences(prompt),
    });
  }
});

// 2. Gemini Grounded AI Fashion Chatbot (searches real local DB catalog!)
router.post('/fashion-assistant', async (req, res) => {
  const message = safeTrim(req.body?.message, 800);
  const preferences = req.body?.preferences ?? null;

  if (!message) {
    res.status(400).json({ error: 'Message is required.' });
    return;
  }

  // Always ground directly on live local database inventory
  const db = readDb();
  const activeShopIds = new Set(db.shops.filter((s) => s.status === 'active').map((s) => s.id));
  const catalog = db.products
    .filter((p) => p.status === 'active' && p.stock > 0 && activeShopIds.has(p.shopId))
    .map((p) => ({
      id: p.id,
      title: p.title,
      shopName: p.shopName,
      shopSlug: p.shopSlug,
      categorySlug: p.categorySlug,
      subcategory: p.subcategory,
      gender: p.gender,
      styles: p.styles,
      colors: p.colors,
      price: getEffectivePrice(p),
      stock: p.stock,
      image: p.images[0] ?? '',
    }));

  const validIds = new Set(catalog.map((p) => p.id));

  const runLocalMatch = () => {
    const criteria = fallbackParsePreferences(message);
    const q = message.toLowerCase();
    const wantsSweater = q.includes('sweater') || q.includes('knit') || q.includes('cardigan') || q.includes('pullover');

    const ranked = catalog
      .map((item) => {
        let score = 0;
        const haystack = `${item.title} ${item.subcategory} ${item.shopName} ${item.categorySlug} ${item.styles.join(' ')} ${item.colors.join(' ')}`.toLowerCase();

        if (criteria.maxBudget && item.price > criteria.maxBudget) {
          return { item, score: -999 };
        }
        if (criteria.maxBudget && item.price <= criteria.maxBudget) {
          score += 22;
        }
        if (wantsSweater && (haystack.includes('sweater') || haystack.includes('knit') || haystack.includes('cardigan') || haystack.includes('pullover'))) {
          score += 50;
        }
        if (criteria.categories.includes(item.categorySlug)) score += 20;
        if (criteria.styles.some((s) => item.styles.includes(s as never))) score += 22;
        if (criteria.colors.some((c) => item.colors.includes(c))) score += 16;

        for (const t of criteria.keywords) {
          if (haystack.includes(t)) score += 14;
          if (t.endsWith('s') && haystack.includes(t.slice(0, -1))) score += 12;
        }
        return { item, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    const picks = ranked.map((r) => ({
      productId: r.item.id,
      title: r.item.title,
      shopName: r.item.shopName,
      shopSlug: r.item.shopSlug,
      price: r.item.price,
      image: r.item.image,
      reason: `${r.item.subcategory} from ${r.item.shopName} at ৳${r.item.price.toLocaleString('en-US')}${criteria.maxBudget ? ` (within your ৳${criteria.maxBudget.toLocaleString('en-US')} budget)` : ''}.`,
    }));

    return {
      reply: picks.length
        ? `I found ${picks.length} in-stock piece${picks.length > 1 ? 's' : ''} matching your request${criteria.maxBudget ? ` under ৳${criteria.maxBudget.toLocaleString('en-US')}` : ''}.`
        : 'I could not find an exact match in current inventory. Try adjusting your budget or broadening your style terms.',
      stylingNote:
        wantsSweater
          ? 'Layer fine-gauge sweaters over crisp poplin shirts or pair oversized knits with wide-leg denim.'
          : 'Balance relaxed silhouettes with tonal neutrals and one structured leather accessory.',
      recommendations: picks,
    };
  };

  if (!getGeminiClient()) {
    res.json({ source: 'fallback', ...runLocalMatch() });
    return;
  }

  try {
    const compactLines = catalog.map(
      (p) =>
        `${p.id} | ${p.title} | ${p.shopName} | ${p.categorySlug}/${p.subcategory} | ${p.gender} | styles:${p.styles.join(',')} | colors:${p.colors.join(',')} | ৳${p.price} | stock:${p.stock}`
    );

    const parsed = await generateGeminiJson<{
      reply?: string;
      stylingNote?: string;
      recommendations?: { productId: string; reason: string }[];
    }>(
      'You are VESTRA Fashion Assistant, a refined luxury stylist chatbot. STRICT RULE: Recommend ONLY products whose exact IDs appear in the AVAILABLE INVENTORY list, and strictly obey any price budget mentioned by the user (e.g. "under 5000 taka" means price <= 5000). Never invent products, prices, or IDs. Return JSON only: {"reply": string, "stylingNote": string, "recommendations": [{"productId": string, "reason": string}]}.',
      `User prompt: "${message}"\nUser preferences: ${JSON.stringify(preferences ?? {})}\n\nAVAILABLE INVENTORY:\n${compactLines.join('\n')}`
    );

    const grounded = Array.isArray(parsed.recommendations)
      ? parsed.recommendations
          .filter((r) => typeof r?.productId === 'string' && validIds.has(r.productId))
          .slice(0, 6)
          .map((r) => {
            const item = catalog.find((c) => c.id === r.productId)!;
            return {
              productId: item.id,
              title: item.title,
              shopName: item.shopName,
              shopSlug: item.shopSlug,
              price: item.price,
              image: item.image,
              reason: safeTrim(r.reason, 220) || `Matches your request at ৳${item.price.toLocaleString('en-US')}.`,
            };
          })
      : [];

    if (grounded.length === 0) {
      res.json({ source: 'fallback', ...runLocalMatch() });
      return;
    }

    res.json({
      source: 'gemini',
      reply: safeTrim(parsed.reply, 600) || `Here are ${grounded.length} matching pieces from VESTRA.`,
      stylingNote: safeTrim(parsed.stylingNote, 320),
      recommendations: grounded,
    });
  } catch (err) {
    console.error('Gemini fashion-assistant fallback:', err instanceof Error ? err.message : err);
    res.json({ source: 'fallback', ...runLocalMatch() });
  }
});

// 3. Gemini Seller Insights
router.post('/seller-insights', async (req, res) => {
  const shopName = safeTrim(req.body?.shopName, 120);
  const metrics = req.body?.metrics ?? {};

  if (!shopName || typeof metrics !== 'object') {
    res.status(400).json({ error: 'Shop name and metrics are required.' });
    return;
  }

  const totalOrders = Number(metrics.totalOrders ?? 0);
  const fallbackInsights = () => {
    if (totalOrders < 1) {
      return {
        summary: `${shopName} has no recorded orders yet.`,
        insights: [
          {
            title: 'Build Initial Order History',
            observation: 'No sales recorded in the current window.',
            action: 'Share a welcome discount coupon and ensure clear studio photography.',
          },
        ],
      };
    }
    const top = Array.isArray(metrics.topProducts) ? metrics.topProducts[0] : null;
    const lowStock = Array.isArray(metrics.lowStockProducts) ? metrics.lowStockProducts : [];
    const insights = [];
    if (top) {
      insights.push({
        title: 'Leading Revenue Driver',
        observation: `${top.title} generated ৳${Number(top.revenue || 0).toLocaleString('en-US')} across ${top.sales} unit(s).`,
        action: 'Highlight this piece in your shop banner and pair it with complementary items.',
      });
    }
    if (lowStock.length > 0) {
      insights.push({
        title: 'Restock Alert',
        observation: `${lowStock.length} active SKU(s) have 5 or fewer units remaining.`,
        action: 'Replenish inventory soon to prevent lost conversions.',
      });
    }
    insights.push({
      title: 'Conversion & Revenue Snapshot',
      observation: `Net revenue is ৳${Number(metrics.netRevenue || 0).toLocaleString('en-US')} from ${totalOrders} order(s).`,
      action: 'Offer a bundle coupon slightly above your average order value.',
    });
    return {
      summary: `Performance summary for ${shopName} grounded in live store records.`,
      insights,
    };
  };

  if (!getGeminiClient() || totalOrders < 1) {
    res.json({ source: totalOrders < 1 ? 'insufficient_data' : 'fallback', ...fallbackInsights() });
    return;
  }

  try {
    const parsed = await generateGeminiJson<{
      summary?: string;
      insights?: { title: string; observation: string; action: string }[];
    }>(
      'You are VESTRA Business Intelligence analyst. Generate crisp, actionable observations strictly grounded in the provided JSON metrics. Never invent numbers. Return JSON only: {"summary": string, "insights": [{"title": string, "observation": string, "action": string}]}.',
      `Shop: ${shopName}\nMetrics: ${JSON.stringify(metrics).slice(0, 4000)}`
    );
    res.json({
      source: 'gemini',
      summary: safeTrim(parsed.summary, 400),
      insights: Array.isArray(parsed.insights) ? parsed.insights.slice(0, 4) : [],
    });
  } catch (err) {
    console.error('Gemini seller-insights fallback:', err instanceof Error ? err.message : err);
    res.json({ source: 'fallback', ...fallbackInsights() });
  }
});

export default router;
