import type {
  Product,
  UserInteraction,
  UserPreferences,
} from '../types.js';
import { getEffectivePrice } from './format.js';

export interface ScoredRecommendation {
  product: Product;
  score: number;
  reasons: string[];
  primaryReason: string;
}

export function scoreProductsForUser(
  products: Product[],
  preferences: UserPreferences | null | undefined,
  interactions: UserInteraction[] = [],
  wishlistIds: string[] = []
): ScoredRecommendation[] {
  const active = products.filter((p) => p.status === 'active' && p.stock > 0);
  const dislikedIds = new Set(
    interactions.filter((i) => i.eventType === 'dislike').map((i) => i.productId)
  );
  const viewedCategories = new Map<string, number>();
  const purchasedCategories = new Map<string, number>();

  for (const ev of interactions) {
    if (ev.eventType === 'view' || ev.eventType === 'click_rec' || ev.eventType === 'cart') {
      viewedCategories.set(ev.categorySlug, (viewedCategories.get(ev.categorySlug) ?? 0) + 1);
    }
    if (ev.eventType === 'purchase') {
      purchasedCategories.set(ev.categorySlug, (purchasedCategories.get(ev.categorySlug) ?? 0) + 1);
    }
  }

  const wishlistSet = new Set(wishlistIds);
  const wishlistCategories = new Set(
    active.filter((p) => wishlistSet.has(p.id)).map((p) => p.categorySlug)
  );

  const scored: ScoredRecommendation[] = active
    .filter((p) => !dislikedIds.has(p.id))
    .map((p) => {
      let score = 0;
      const reasons: string[] = [];
      const price = getEffectivePrice(p);

      // Base quality signal
      score += Math.min(12, p.rating * 2 + Math.log10(Math.max(1, p.salesCount)) * 2);

      if (preferences) {
        if (preferences.categories.includes(p.categorySlug)) {
          score += 32;
          reasons.push(`Matches your ${p.categorySlug} interest`);
        }

        const matchedStyles = p.styles.filter((s) => preferences.styles.includes(s));
        if (matchedStyles.length > 0) {
          score += 28 + (matchedStyles.length - 1) * 10;
          reasons.push(`Fits your ${matchedStyles[0]} style`);
        }

        const matchedColors = p.colors.filter((c) => preferences.colors.includes(c));
        if (matchedColors.length > 0) {
          score += 18 + (matchedColors.length - 1) * 5;
          reasons.push(`In your palette (${matchedColors[0]})`);
        }

        if (preferences.maxBudget > 0 && price <= preferences.maxBudget && price >= (preferences.minBudget || 0)) {
          score += 20;
          reasons.push(`Within your ৳${preferences.maxBudget.toLocaleString('en-US')} budget`);
        } else if (preferences.maxBudget > 0 && price > preferences.maxBudget) {
          score -= 22;
        }

        if (preferences.preferredShops.includes(p.shopSlug)) {
          score += 16;
          reasons.push(`From ${p.shopName}, a shop you follow`);
        }

        if (preferences.sizes.length > 0 && p.sizes.some((s) => preferences.sizes.includes(s))) {
          score += 8;
        }
      }

      if (wishlistCategories.has(p.categorySlug) && !wishlistSet.has(p.id)) {
        score += 14;
        reasons.push('Similar to items in your wishlist');
      }

      const viewBoost = viewedCategories.get(p.categorySlug) ?? 0;
      if (viewBoost > 0) {
        score += Math.min(20, viewBoost * 5);
        if (!reasons.length) reasons.push(`Inspired by your recent ${p.categorySlug} browsing`);
      }

      const purchaseBoost = purchasedCategories.get(p.categorySlug) ?? 0;
      if (purchaseBoost > 0) {
        score += Math.min(18, purchaseBoost * 6);
        reasons.push('Pairs with your previous orders');
      }

      if (reasons.length === 0) {
        reasons.push(p.featured ? 'Featured editorial pick' : `Top rated at ${p.shopName}`);
      }

      return {
        product: p,
        score: Math.round(score),
        reasons,
        primaryReason: reasons[0],
      };
    });

  return scored.sort((a, b) => b.score - a.score);
}
