import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client using server-side environment variable only
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function safeTrim(value: unknown, max = 1000): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function extractJsonText(raw: string | undefined): string {
  if (!raw) return '{}';
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```\s*$/, '');
  return cleaned || '{}';
}

const VALID_STYLES = [
  'minimalist',
  'casual',
  'streetwear',
  'formal',
  'smart-casual',
  'traditional',
  'vintage',
  'luxury',
];

const VALID_CATEGORIES = [
  'womenswear',
  'menswear',
  'traditional',
  'streetwear',
  'accessories',
  'footwear',
  'kidswear',
];

const VALID_COLORS = ['Black', 'White', 'Beige', 'Gray', 'Blue', 'Brown', 'Pastels'];

function fallbackParsePreferences(query: string) {
  const q = query.toLowerCase();
  const categories = VALID_CATEGORIES.filter(
    (c) =>
      q.includes(c) ||
      (c === 'womenswear' && (q.includes('women') || q.includes('blazer') || q.includes('dress') || q.includes('saree'))) ||
      (c === 'menswear' && (q.includes('men') || q.includes('shirt') || q.includes('trouser') || q.includes('panjabi'))) ||
      (c === 'traditional' && (q.includes('jamdani') || q.includes('kurta') || q.includes('heritage'))) ||
      (c === 'streetwear' && (q.includes('hoodie') || q.includes('oversized') || q.includes('jeans') || q.includes('denim'))) ||
      (c === 'footwear' && (q.includes('shoe') || q.includes('loafer') || q.includes('sneaker') || q.includes('boot'))) ||
      (c === 'accessories' && (q.includes('bag') || q.includes('tote') || q.includes('belt') || q.includes('wallet')))
  );
  const styles = VALID_STYLES.filter(
    (s) =>
      q.includes(s) ||
      (s === 'smart-casual' && (q.includes('university') || q.includes('presentation') || q.includes('campus'))) ||
      (s === 'minimalist' && q.includes('neutral'))
  );
  const colors = VALID_COLORS.filter(
    (c) =>
      q.includes(c.toLowerCase()) ||
      (c === 'Beige' && (q.includes('neutral') || q.includes('cream') || q.includes('ivory') || q.includes('taupe')))
  );
  const budgetMatch = q.match(/(?:under|below|max|budget|৳|bdt|tk)\s*([\d,]+)/i);
  const maxBudget = budgetMatch ? Number(budgetMatch[1].replace(/,/g, '')) : undefined;
  const keywords = q
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9]/g, ''))
    .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with', 'under', 'looking', 'outfit', 'need'].includes(w))
    .slice(0, 8);

  return {
    categories,
    styles,
    colors,
    maxBudget: Number.isFinite(maxBudget) && (maxBudget ?? 0) > 0 ? maxBudget : undefined,
    keywords,
    summary: `Interpreted as ${[
      ...styles,
      ...categories,
      ...colors.map((c) => c.toLowerCase()),
      maxBudget ? `under ৳${maxBudget.toLocaleString('en-US')}` : '',
    ]
      .filter(Boolean)
      .join(' · ') || 'general marketplace discovery'}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'vestra-api' });
  });

  // 1. Gemini Natural-Language Preference Parsing
  app.post('/api/ai/parse-preferences', async (req, res) => {
    const prompt = safeTrim(req.body?.prompt, 600);
    if (!prompt) {
      return res.status(400).json({ error: 'Please provide a fashion preference prompt.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.json({
        source: 'fallback',
        criteria: fallbackParsePreferences(prompt),
        note: 'Using local structured parser because GEMINI_API_KEY is not configured in server secrets.',
      });
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction:
          'You are VESTRA Intelligence preference parser. Convert a shopper natural-language fashion request into strict JSON search criteria using only the allowed categories, styles, and colors. Do not invent products or prices. Return concise valid JSON.',
        input: `Customer request: "${prompt}"\nAllowed categories: ${VALID_CATEGORIES.join(', ')}\nAllowed styles: ${VALID_STYLES.join(', ')}\nAllowed colors: ${VALID_COLORS.join(', ')}`,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              categories: { type: 'array', items: { type: 'string' } },
              styles: { type: 'array', items: { type: 'string' } },
              colors: { type: 'array', items: { type: 'string' } },
              minBudget: { type: 'number' },
              maxBudget: { type: 'number' },
              keywords: { type: 'array', items: { type: 'string' } },
              occasion: { type: 'string' },
              summary: { type: 'string' },
            },
            required: ['categories', 'styles', 'colors', 'keywords', 'summary'],
          },
        },
      });

      const parsed = JSON.parse(extractJsonText(interaction.output_text));
      const criteria = {
        categories: Array.isArray(parsed.categories)
          ? parsed.categories.filter((c: string) => VALID_CATEGORIES.includes(c))
          : [],
        styles: Array.isArray(parsed.styles)
          ? parsed.styles.filter((s: string) => VALID_STYLES.includes(s))
          : [],
        colors: Array.isArray(parsed.colors)
          ? parsed.colors.filter((c: string) => VALID_COLORS.includes(c))
          : [],
        minBudget: typeof parsed.minBudget === 'number' && parsed.minBudget >= 0 ? parsed.minBudget : undefined,
        maxBudget: typeof parsed.maxBudget === 'number' && parsed.maxBudget > 0 ? parsed.maxBudget : undefined,
        keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 8) : [],
        occasion: typeof parsed.occasion === 'string' ? parsed.occasion.slice(0, 80) : undefined,
        summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 240) : 'Tailored style criteria',
      };

      return res.json({ source: 'gemini', criteria });
    } catch (error) {
      console.error('Gemini parse-preferences error:', error);
      return res.json({
        source: 'fallback',
        criteria: fallbackParsePreferences(prompt),
        note: 'Using local structured parser because the Gemini service is temporarily unavailable.',
      });
    }
  });

  // 2. Gemini Grounded AI Fashion Assistant
  app.post('/api/ai/fashion-assistant', async (req, res) => {
    const message = safeTrim(req.body?.message, 800);
    const rawCatalog = Array.isArray(req.body?.catalog) ? req.body.catalog : [];
    const preferences = req.body?.preferences ?? null;

    if (!message) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    interface CatalogDigestItem {
      id: string;
      title: string;
      shopName: string;
      categorySlug: string;
      gender: string;
      styles: string[];
      colors: string[];
      price: number;
      stock: number;
    }

    // Strict allowlist map of real products supplied from live marketplace inventory
    const catalog: CatalogDigestItem[] = rawCatalog
      .slice(0, 80)
      .filter((p: Record<string, unknown>) => typeof p?.id === 'string' && typeof p?.title === 'string')
      .map((p: Record<string, unknown>): CatalogDigestItem => ({
        id: String(p.id),
        title: String(p.title).slice(0, 120),
        shopName: String(p.shopName ?? '').slice(0, 80),
        categorySlug: String(p.categorySlug ?? '').slice(0, 40),
        gender: String(p.gender ?? 'unisex'),
        styles: Array.isArray(p.styles) ? p.styles.slice(0, 5).map(String) : [],
        colors: Array.isArray(p.colors) ? p.colors.slice(0, 5).map(String) : [],
        price: Number(p.effectivePrice ?? p.price ?? 0),
        stock: Number(p.stock ?? 0),
      }))
      .filter((p: CatalogDigestItem) => p.stock > 0);

    const validIds = new Set(catalog.map((p: CatalogDigestItem) => p.id));

    const runLocalMatch = () => {
      const criteria = fallbackParsePreferences(message);
      const tokens = message
        .toLowerCase()
        .split(/\s+/)
        .map((t) => t.replace(/[^a-z0-9]/g, ''))
        .filter((t) => t.length >= 3);

      const ranked = catalog
        .map((item) => {
          let score = 0;
          if (criteria.categories.includes(item.categorySlug)) score += 30;
          if (criteria.styles.some((s) => item.styles.includes(s))) score += 25;
          if (criteria.colors.some((c) => item.colors.includes(c))) score += 16;
          if (criteria.maxBudget && item.price <= criteria.maxBudget) score += 20;
          const haystack = `${item.title} ${item.shopName} ${item.categorySlug} ${item.styles.join(' ')} ${item.colors.join(' ')}`.toLowerCase();
          for (const t of tokens) {
            if (haystack.includes(t)) score += 8;
          }
          return { item, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 4);

      const picks = ranked.map((r) => ({
        productId: r.item.id,
        reason: `Matches your request across ${r.item.categorySlug} at ৳${r.item.price.toLocaleString('en-US')}.`,
      }));

      return {
        reply: picks.length
          ? `Here are ${picks.length} available pieces from our marketplace that align closely with your request${criteria.maxBudget ? ` within ৳${criteria.maxBudget.toLocaleString('en-US')}` : ''}.`
          : 'I could not find an exact match in current inventory. Try broadening your budget or style terms.',
        recommendations: picks,
        stylingNote:
          'Balance relaxed silhouettes with tonal neutrals and one structured accessory from Mati Goods.',
      };
    };

    const ai = getGeminiClient();
    if (!ai) {
      return res.json({
        source: 'fallback',
        ...runLocalMatch(),
        note: 'Using deterministic catalog matching while Gemini API is unconfigured.',
      });
    }

    try {
      const compactCatalog = catalog.map(
        (p) =>
          `${p.id} | ${p.title} | ${p.shopName} | ${p.categorySlug} | ${p.gender} | styles:${p.styles.join(',')} | colors:${p.colors.join(',')} | ৳${p.price}`
      );

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction:
          'You are VESTRA Fashion Assistant, a refined luxury editorial stylist. STRICT RULE: Recommend ONLY products whose exact IDs appear in the provided INVENTORY list. Never invent products, prices, discounts, stock, sellers, or links. Explain briefly why each selected piece matches the shopper request and preferences. Return valid JSON.',
        input: `Shopper request: ${message}\nShopper preferences: ${JSON.stringify(preferences ?? {})}\n\nAVAILABLE INVENTORY:\n${compactCatalog.join('\n')}`,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              stylingNote: { type: 'string' },
              recommendations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    productId: { type: 'string' },
                    reason: { type: 'string' },
                  },
                  required: ['productId', 'reason'],
                },
              },
            },
            required: ['reply', 'stylingNote', 'recommendations'],
          },
        },
      });

      const parsed = JSON.parse(extractJsonText(interaction.output_text));
      const grounded = Array.isArray(parsed.recommendations)
        ? parsed.recommendations
            .filter((r: { productId?: string }) => typeof r?.productId === 'string' && validIds.has(r.productId))
            .slice(0, 5)
            .map((r: { productId: string; reason?: string }) => ({
              productId: r.productId,
              reason: safeTrim(r.reason, 220) || 'Selected for your styling brief.',
            }))
        : [];

      if (grounded.length === 0) {
        return res.json({ source: 'fallback', ...runLocalMatch() });
      }

      return res.json({
        source: 'gemini',
        reply: safeTrim(parsed.reply, 600),
        stylingNote: safeTrim(parsed.stylingNote, 320),
        recommendations: grounded,
      });
    } catch (error) {
      console.error('Gemini fashion-assistant error:', error);
      return res.json({
        source: 'fallback',
        ...runLocalMatch(),
        note: 'Using catalog search fallback because Gemini is temporarily unavailable.',
      });
    }
  });

  // 3. Gemini Seller Business Intelligence Insights
  app.post('/api/ai/seller-insights', async (req, res) => {
    const shopName = safeTrim(req.body?.shopName, 120);
    const metrics = req.body?.metrics ?? {};

    if (!shopName || typeof metrics !== 'object') {
      return res.status(400).json({ error: 'Shop name and authorized metrics are required.' });
    }

    const totalOrders = Number(metrics.totalOrders ?? 0);
    if (totalOrders < 1) {
      return res.json({
        source: 'insufficient_data',
        summary: 'More sales history is needed before generating trend-based business recommendations.',
        insights: [
          {
            title: 'Build Initial Order History',
            observation: `${shopName} has no recorded orders in the selected date window yet.`,
            action: 'Consider sharing a welcome coupon or featuring your strongest margin piece to gather initial conversion data.',
          },
        ],
      });
    }

    const buildGroundedFallback = () => {
      const top = Array.isArray(metrics.topProducts) ? metrics.topProducts[0] : null;
      const lowStock = Array.isArray(metrics.lowStockProducts) ? metrics.lowStockProducts : [];
      const insights = [];
      if (top) {
        insights.push({
          title: 'Leading Revenue Driver',
          observation: `${top.title} generated ৳${Number(top.revenue || 0).toLocaleString('en-US')} across ${top.sales} unit(s).`,
          action: 'Highlight this item in your storefront featured banner and bundle it with complementary accessories.',
        });
      }
      if (lowStock.length > 0) {
        insights.push({
          title: 'Inventory Replenishment Alert',
          observation: `${lowStock.length} active product(s) have 5 or fewer units left in stock (${lowStock.map((p: { title: string }) => p.title).slice(0, 2).join(', ')}).`,
          action: 'Restock top-converting SKUs early to avoid missed sales from low availability.',
        });
      }
      insights.push({
        title: 'Revenue & Conversion Snapshot',
        observation: `Net revenue stands at ৳${Number(metrics.netRevenue || 0).toLocaleString('en-US')} from ${totalOrders} orders (AOV ৳${Number(metrics.averageOrderValue || 0).toLocaleString('en-US')}, conversion ${Number(metrics.conversionRate || 0)}%).`,
        action: 'Test a targeted minimum-spend discount slightly above your current AOV to lift basket size.',
      });
      return {
        summary: `Aggregated review of ${shopName} performance grounded strictly on live store records.`,
        insights,
      };
    };

    const ai = getGeminiClient();
    if (!ai) {
      return res.json({
        source: 'fallback',
        ...buildGroundedFallback(),
      });
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction:
          'You are VESTRA Business Intelligence analyst. Generate crisp, actionable observations strictly grounded in the provided seller-specific JSON metrics. Never fabricate revenue numbers or claim metrics that are not supplied. Keep tone concise and executive.',
        input: `Shop: ${shopName}\nAuthorized Metrics:\n${JSON.stringify(metrics).slice(0, 4500)}`,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              insights: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    observation: { type: 'string' },
                    action: { type: 'string' },
                  },
                  required: ['title', 'observation', 'action'],
                },
              },
            },
            required: ['summary', 'insights'],
          },
        },
      });

      const parsed = JSON.parse(extractJsonText(interaction.output_text));
      return res.json({
        source: 'gemini',
        summary: safeTrim(parsed.summary, 400),
        insights: Array.isArray(parsed.insights) ? parsed.insights.slice(0, 4) : [],
      });
    } catch (error) {
      console.error('Gemini seller-insights error:', error);
      return res.json({
        source: 'fallback',
        ...buildGroundedFallback(),
      });
    }
  });

  // Mount Vite middlewares in dev, serve /dist in prod
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VESTRA server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VESTRA server:', err);
  process.exit(1);
});
