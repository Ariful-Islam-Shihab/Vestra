import type {
  Product,
  RecommendationEvent,
  ScoredRecommendation,
  UserInteraction,
  UserPreferences,
} from '../types/vestra';
import { getEffectivePrice } from './format';

export interface RecommendationWeights {
  categoryMatch: number;
  styleMatch: number;
  colorMatch: number;
  budgetMatch: number;
  shopMatch: number;
  popularity: number;
  rating: number;
  interactionPurchase: number;
  interactionCart: number;
  interactionWishlist: number;
  interactionRepeatView: number;
  interactionSingleView: number;
  interactionDislike: number;
  collaborativeBoost: number;
}

export const DEFAULT_RECOMMENDATION_WEIGHTS: RecommendationWeights = {
  categoryMatch: 22,
  styleMatch: 18,
  colorMatch: 12,
  budgetMatch: 14,
  shopMatch: 10,
  popularity: 8,
  rating: 6,
  interactionPurchase: 20,
  interactionCart: 14,
  interactionWishlist: 12,
  interactionRepeatView: 8,
  interactionSingleView: 4,
  interactionDislike: -50,
  collaborativeBoost: 15,
};

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

export function scoreProductsForUser(
  products: Product[],
  preferences: UserPreferences | null,
  interactions: UserInteraction[],
  allInteractions: UserInteraction[] = [],
  options?: {
    userId?: string;
    excludeProductIds?: string[];
    weights?: Partial<RecommendationWeights>;
    limit?: number;
  }
): ScoredRecommendation[] {
  const weights: RecommendationWeights = {
    ...DEFAULT_RECOMMENDATION_WEIGHTS,
    ...(options?.weights ?? {}),
  };
  const excluded = new Set(options?.excludeProductIds ?? []);
  const activeProducts = products.filter(
    (p) => p.status === 'active' && p.stock > 0 && !excluded.has(p.id)
  );
  const productById = new Map(products.map((p) => [p.id, p]));

  // Derive user behavioral profile
  const userCategoryAffinities = new Map<string, number>();
  const userStyleAffinities = new Map<string, number>();
  const userColorAffinities = new Map<string, number>();
  const viewCounts = new Map<string, number>();
  const purchasedIds = new Set<string>();
  const dislikedIds = new Set<string>();
  const positiveProductIds = new Set<string>();

  for (const event of interactions) {
    const prod = productById.get(event.productId);
    let signalWeight = 0;

    if (event.eventType === 'purchase') {
      purchasedIds.add(event.productId);
      positiveProductIds.add(event.productId);
      signalWeight = weights.interactionPurchase;
    } else if (event.eventType === 'cart') {
      positiveProductIds.add(event.productId);
      signalWeight = weights.interactionCart;
    } else if (event.eventType === 'wishlist') {
      positiveProductIds.add(event.productId);
      signalWeight = weights.interactionWishlist;
    } else if (event.eventType === 'view' || event.eventType === 'click_rec') {
      const prev = viewCounts.get(event.productId) ?? 0;
      viewCounts.set(event.productId, prev + 1);
      signalWeight = prev >= 1 ? weights.interactionRepeatView : weights.interactionSingleView;
    } else if (event.eventType === 'dislike') {
      dislikedIds.add(event.productId);
      signalWeight = weights.interactionDislike;
    }

    if (!prod || signalWeight === 0) continue;

    userCategoryAffinities.set(
      prod.categorySlug,
      (userCategoryAffinities.get(prod.categorySlug) ?? 0) + signalWeight
    );
    for (const style of prod.styles) {
      const key = normalizeToken(style);
      userStyleAffinities.set(key, (userStyleAffinities.get(key) ?? 0) + signalWeight * 0.7);
    }
    for (const color of prod.colors) {
      const key = normalizeToken(color);
      userColorAffinities.set(key, (userColorAffinities.get(key) ?? 0) + signalWeight * 0.45);
    }
  }

  // Lightweight item-to-item collaborative filtering from co-occurring users
  const collaborativeScores = new Map<string, number>();
  if (allInteractions.length > 0 && positiveProductIds.size > 0 && options?.userId) {
    const userToProducts = new Map<string, Set<string>>();
    for (const ev of allInteractions) {
      if (ev.userId === options.userId) continue;
      if (ev.eventType === 'dislike') continue;
      if (!userToProducts.has(ev.userId)) {
        userToProducts.set(ev.userId, new Set());
      }
      userToProducts.get(ev.userId)!.add(ev.productId);
    }
    for (const otherSet of userToProducts.values()) {
      let overlap = 0;
      for (const pid of positiveProductIds) {
        if (otherSet.has(pid)) overlap += 1;
      }
      if (overlap === 0) continue;
      const sim = overlap / Math.sqrt(positiveProductIds.size * otherSet.size);
      for (const candidatePid of otherSet) {
        if (!positiveProductIds.has(candidatePid)) {
          collaborativeScores.set(
            candidatePid,
            (collaborativeScores.get(candidatePid) ?? 0) + sim * weights.collaborativeBoost
          );
        }
      }
    }
  }

  const maxSales = Math.max(1, ...activeProducts.map((p) => p.salesCount));
  const maxViews = Math.max(1, ...activeProducts.map((p) => p.viewsCount));
  const prefCats = new Set((preferences?.categories ?? []).map(normalizeToken));
  const prefStyles = new Set((preferences?.styles ?? []).map(normalizeToken));
  const prefColors = new Set((preferences?.colors ?? []).map(normalizeToken));
  const prefShops = new Set((preferences?.preferredShops ?? []).map(normalizeToken));

  const scored: ScoredRecommendation[] = activeProducts.map((product) => {
    let score = 0;
    const reasons: string[] = [];
    const effectivePrice = getEffectivePrice(product);

    // Explicit suppression for disliked items
    if (dislikedIds.has(product.id)) {
      return {
        product,
        score: -999,
        reasons: ['Hidden based on your feedback'],
        primaryReason: 'Hidden based on your feedback',
      };
    }

    // 1. Onboarding preference matching (handles cold-start cleanly)
    if (prefCats.has(normalizeToken(product.categorySlug))) {
      score += weights.categoryMatch;
      reasons.push(`Matches your ${product.categorySlug.replace(/-/g, ' ')} preference`);
    }

    const matchedStyles = product.styles.filter((s) => prefStyles.has(normalizeToken(s)));
    if (matchedStyles.length > 0) {
      score += weights.styleMatch * Math.min(2, matchedStyles.length * 0.85);
      reasons.push(`Aligned with your ${matchedStyles[0]} style`);
    }

    const matchedColors = product.colors.filter((c) => prefColors.has(normalizeToken(c)));
    if (matchedColors.length > 0) {
      score += weights.colorMatch * Math.min(1.5, matchedColors.length * 0.75);
      reasons.push(`Features ${matchedColors[0].toLowerCase()} tones you favor`);
    }

    if (preferences && preferences.maxBudget > 0) {
      if (effectivePrice >= preferences.minBudget && effectivePrice <= preferences.maxBudget) {
        score += weights.budgetMatch;
        reasons.push('Matches your preferred budget');
      } else if (effectivePrice > preferences.maxBudget && effectivePrice <= preferences.maxBudget * 1.15) {
        score += weights.budgetMatch * 0.35;
      }
    }

    if (
      prefShops.has(normalizeToken(product.shopId)) ||
      prefShops.has(normalizeToken(product.shopSlug))
    ) {
      score += weights.shopMatch;
      reasons.push(`From ${product.shopName}, a shop you follow`);
    }

    // 2. Behavioral affinity from views, wishlist, cart, purchases
    const catAff = userCategoryAffinities.get(product.categorySlug) ?? 0;
    if (catAff > 0) {
      score += Math.min(18, catAff * 0.5);
      if (reasons.length < 2) {
        reasons.push(`Because you explored ${product.categorySlug.replace(/-/g, ' ')}`);
      }
    } else if (catAff < 0) {
      score += Math.max(-20, catAff * 0.5);
    }

    let styleAffTotal = 0;
    for (const style of product.styles) {
      styleAffTotal += userStyleAffinities.get(normalizeToken(style)) ?? 0;
    }
    if (styleAffTotal > 0) {
      score += Math.min(14, styleAffTotal * 0.45);
      if (!reasons.some((r) => r.includes('wishlist') || r.includes('explored'))) {
        reasons.push('Similar to pieces in your activity');
      }
    }

    // 3. Collaborative boost
    const collab = collaborativeScores.get(product.id) ?? 0;
    if (collab > 0) {
      score += Math.min(18, collab);
      reasons.push('Popular among shoppers with similar taste');
    }

    // 4. Popularity & Rating baseline (cold-start & quality floor)
    const popularityNorm =
      0.65 * (product.salesCount / maxSales) + 0.35 * (product.viewsCount / maxViews);
    score += popularityNorm * weights.popularity;
    score += (product.rating / 5) * weights.rating;

    if (product.featured) {
      score += 3;
    }

    // Avoid over-recommending already purchased products
    if (purchasedIds.has(product.id)) {
      score -= 18;
    }

    if (reasons.length === 0) {
      reasons.push(
        product.rating >= 4.7
          ? 'Top-rated piece across the marketplace'
          : 'Trending among VESTRA shoppers'
      );
    }

    return {
      product,
      score: Math.round(score * 100) / 100,
      reasons,
      primaryReason: reasons[0],
    };
  });

  const sorted = scored
    .filter((item) => item.score > -100)
    .sort((a, b) => b.score - a.score || b.product.rating - a.product.rating);

  return typeof options?.limit === 'number' ? sorted.slice(0, options.limit) : sorted;
}

export function getSimilarProducts(
  target: Product,
  allProducts: Product[],
  limit = 4
): ScoredRecommendation[] {
  return allProducts
    .filter((p) => p.id !== target.id && p.status === 'active' && p.stock > 0)
    .map((candidate) => {
      let score = 0;
      const reasons: string[] = [];
      if (candidate.categorySlug === target.categorySlug) {
        score += 30;
        reasons.push(`Same ${target.categorySlug.replace(/-/g, ' ')} category`);
      }
      if (candidate.gender === target.gender) {
        score += 12;
      }
      const sharedStyles = candidate.styles.filter((s) => target.styles.includes(s));
      if (sharedStyles.length > 0) {
        score += sharedStyles.length * 14;
        reasons.push(`Shared ${sharedStyles[0]} aesthetic`);
      }
      const sharedColors = candidate.colors.filter((c) => target.colors.includes(c));
      if (sharedColors.length > 0) {
        score += sharedColors.length * 8;
        reasons.push(`Complementary ${sharedColors[0].toLowerCase()} palette`);
      }
      const priceDiff =
        Math.abs(getEffectivePrice(candidate) - getEffectivePrice(target)) /
        Math.max(1, getEffectivePrice(target));
      if (priceDiff <= 0.35) {
        score += 10;
        reasons.push('Similar price range');
      }
      if (candidate.shopId !== target.shopId) {
        score += 3; // encourage cross-shop discovery
      }
      return {
        product: candidate,
        score,
        reasons: reasons.length ? reasons : ['Curated marketplace alternative'],
        primaryReason: reasons[0] ?? 'Curated marketplace alternative',
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export interface RecommendationMetrics {
  impressions: number;
  clicks: number;
  addToCarts: number;
  purchases: number;
  dismissals: number;
  ctr: number;
  addToCartRate: number;
  purchaseRate: number;
  coverage: number;
  newUserCtr: number;
  returningUserCtr: number;
  totalCatalogProducts: number;
  uniqueRecommendedProducts: number;
}

export function computeRecommendationMetrics(
  events: RecommendationEvent[],
  totalActiveProducts: number
): RecommendationMetrics {
  const impressions = events.filter((e) => e.eventType === 'impression').length;
  const clicks = events.filter((e) => e.eventType === 'click').length;
  const addToCarts = events.filter((e) => e.eventType === 'add_to_cart').length;
  const purchases = events.filter((e) => e.eventType === 'purchase').length;
  const dismissals = events.filter((e) => e.eventType === 'dismiss').length;

  const uniqueRecommended = new Set(
    events.filter((e) => e.eventType === 'impression').map((e) => e.productId)
  ).size;

  const newImp = events.filter((e) => e.eventType === 'impression' && e.isNewUser).length;
  const newClk = events.filter((e) => e.eventType === 'click' && e.isNewUser).length;
  const retImp = events.filter((e) => e.eventType === 'impression' && !e.isNewUser).length;
  const retClk = events.filter((e) => e.eventType === 'click' && !e.isNewUser).length;

  const pct = (num: number, den: number) =>
    den > 0 ? Math.round((num / den) * 1000) / 10 : 0;

  return {
    impressions,
    clicks,
    addToCarts,
    purchases,
    dismissals,
    ctr: pct(clicks, impressions),
    addToCartRate: pct(addToCarts, Math.max(clicks, impressions)),
    purchaseRate: pct(purchases, impressions),
    coverage: pct(uniqueRecommended, Math.max(1, totalActiveProducts)),
    newUserCtr: pct(newClk, newImp),
    returningUserCtr: pct(retClk, retImp),
    totalCatalogProducts: totalActiveProducts,
    uniqueRecommendedProducts: uniqueRecommended,
  };
}
