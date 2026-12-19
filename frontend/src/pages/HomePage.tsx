import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, Star } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { IMG_HERO } from '../data/seedCatalog';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export const HomePage: React.FC = () => {
  const {
    products,
    shops,
    categories,
    currentUser,
    currentPreferences,
    wishlist,
    recentlyViewed,
    recommendations,
  } = useVestra();

  const activeProducts = useMemo(
    () => products.filter((p) => p.status === 'active' && p.stock > 0),
    [products]
  );

  const recommendedForYou = useMemo(
    () => recommendations.slice(0, 4),
    [recommendations]
  );

  const preferredStylePicks = useMemo(() => {
    const preferred = currentPreferences?.styles ?? [];
    if (!currentUser || preferred.length === 0) {
      const sorted = [...activeProducts].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      const picked: typeof sorted = [];
      const seenShops = new Set<string>();
      for (const p of sorted) {
        if (!seenShops.has(p.shopId)) {
          picked.push(p);
          seenShops.add(p.shopId);
          if (picked.length === 4) break;
        }
      }
      if (picked.length < 4) {
        for (const p of sorted) {
          if (!picked.some((x) => x.id === p.id)) {
            picked.push(p);
            if (picked.length === 4) break;
          }
        }
      }
      return picked;
    }
    return activeProducts
      .filter((p) => p.styles.some((s) => preferred.includes(s)))
      .slice(0, 4);
  }, [activeProducts, currentPreferences, currentUser]);

  const wishlistSimilar = useMemo(() => {
    if (wishlist.length === 0) return [];
    const base = activeProducts.find((p) => wishlist.includes(p.id));
    if (!base) return [];
    return activeProducts
      .filter((p) => p.id !== base.id && p.categorySlug === base.categorySlug)
      .slice(0, 4);
  }, [activeProducts, wishlist]);

  const recentProducts = useMemo(
    () =>
      recentlyViewed
        .map((id) => activeProducts.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 4),
    [recentlyViewed, activeProducts]
  );

  const trendingProducts = useMemo(
    () => [...activeProducts].sort((a, b) => b.salesCount - a.salesCount).slice(0, 4),
    [activeProducts]
  );

  const featuredShops = useMemo(
    () => shops.filter((s) => s.status === 'active' && s.featured).slice(0, 4),
    [shops]
  );

  return (
    <div className="bg-[#FAF9F6]">
      {/* Editorial Hero Section */}
      <section className="relative h-[540px] md:h-[620px] w-full overflow-hidden bg-[#E9E4DC]">
        <SafeImage
          src={IMG_HERO}
          alt="VESTRA autumn editorial collection in sunlit travertine gallery"
          className="w-full h-full object-cover object-[28%_center] md:object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#181614]/82 via-[#181614]/45 to-[#181614]/15 md:bg-gradient-to-r md:from-[#181614]/78 md:via-[#181614]/38 md:to-transparent"
          aria-hidden="true"
        />
        <div className="absolute inset-0 max-w-[1380px] mx-auto px-4 md:px-8 flex flex-col justify-end pb-12 md:pb-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl text-white"
          >
            <p className="text-[12px] tracking-[0.2em] text-[#E6D9C7] mb-3">
              Multi-Vendor Atelier Marketplace
            </p>
            <h1 className="font-display text-[40px] md:text-[64px] leading-[1.05] font-medium headline-balance mb-4">
              Quiet luxury, curated for your wardrobe.
            </h1>
            <p className="text-[15px] md:text-[16px] text-white/90 max-w-lg leading-relaxed mb-7">
              Discover independent fashion studios across Dhaka, Narayanganj, and Chattogram — brought together by VESTRA Intelligence.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#FAF9F6] text-[#202020] text-sm font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
              >
                Explore Marketplace
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/fashion-assistant"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white/15 backdrop-blur-sm border border-white/40 text-white text-sm font-medium hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                Ask AI Stylist
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Personalized or General Primary Product Shelf */}
      <section className="max-w-[1380px] mx-auto px-4 md:px-8 py-16 md:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 border-b border-[#E6E2DC] pb-5">
          <div>
            <p className="text-xs tracking-[0.14em] text-[#8C7355] mb-1">
              {currentUser ? 'VESTRA Intelligence' : 'Curated Discovery'}
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-[#202020]">
              {currentUser ? `Recommended For You, ${currentUser.displayName.split(' ')[0]}` : 'Trending Across All Ateliers'}
            </h2>
            {currentUser && currentPreferences?.styles?.length ? (
              <p className="text-sm text-[#5F5B56] mt-1">
                Weighted toward {currentPreferences.styles.slice(0, 3).join(' · ')}
                {currentPreferences.maxBudget ? ` · Under ৳${currentPreferences.maxBudget.toLocaleString('en-US')}` : ''}
              </p>
            ) : null}
            {currentUser && !currentPreferences?.onboardingCompleted ? (
              <p className="text-sm text-[#5F5B56] mt-1">
                Complete your style preferences to tailor this feed to your wardrobe.
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-5 text-sm shrink-0">
            <Link to={currentUser ? '/profile' : '/login'} className="text-[#8C7355] hover:text-[#202020] whitespace-nowrap">
              {currentUser ? (currentPreferences?.onboardingCompleted ? 'Refine preferences' : 'Personalize feed') : 'Sign in to personalize'}
            </Link>
            <Link to="/products" className="text-[#202020] hover:text-[#8C7355] inline-flex items-center gap-1 whitespace-nowrap">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {currentUser
            ? recommendedForYou.map(({ product, primaryReason }) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  reason={primaryReason}
                  section="Recommended For You"
                  showDislike
                />
              ))
            : trendingProducts.map((product) => (
                <ProductCard key={product.id} product={product} section="Trending" />
              ))}
        </div>
      </section>

      {/* Popular Categories Editorial Band */}
      <section className="bg-white border-y border-[#E6E2DC] py-16">
        <div className="max-w-[1380px] mx-auto px-4 md:px-8">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">Departments</p>
              <h2 className="font-display text-3xl md:text-4xl font-medium">Shop by Category</h2>
            </div>
            <Link to="/products" className="text-sm text-[#5F5B56] hover:text-[#202020]">
              All categories
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
            {categories.slice(0, 6).map((cat) => (
              <Link key={cat.slug} to={`/categories/${cat.slug}`} className="group block">
                <div className="aspect-[3/4] overflow-hidden bg-[#F3F0EA] border border-[#E6E2DC]">
                  <SafeImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <p className="text-sm font-medium text-[#202020] mt-2.5 group-hover:text-[#8C7355] transition-colors">
                  {cat.name}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Secondary Personalized Shelf */}
      <section className="max-w-[1380px] mx-auto px-4 md:px-8 py-16">
        <div className="flex items-end justify-between border-b border-[#E6E2DC] pb-4 mb-10">
          <div>
            <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">
              {currentUser && currentPreferences?.styles?.length ? 'Your Preferred Styles' : 'New Arrivals'}
            </p>
            <h2 className="font-display text-3xl font-medium">
              {currentUser && currentPreferences?.styles?.length
                ? 'Pieces Matching Your Aesthetic'
                : 'Fresh From Our Independent Shops'}
            </h2>
          </div>
          <Link to="/products?sort=newest" className="text-sm text-[#5F5B56] hover:text-[#202020]">
            Explore new
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {preferredStylePicks.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              section={currentUser && currentPreferences?.styles?.length ? 'Your Preferred Styles' : 'New Arrivals'}
            />
          ))}
        </div>
      </section>

      {/* Wishlist Similar or Recently Viewed */}
      {(wishlistSimilar.length > 0 || recentProducts.length > 0) && (
        <section className="max-w-[1380px] mx-auto px-4 md:px-8 pb-16">
          <div className="flex items-end justify-between border-b border-[#E6E2DC] pb-4 mb-10">
            <h2 className="font-display text-3xl font-medium">
              {wishlistSimilar.length > 0 ? 'Similar to Your Wishlist' : 'Recently Viewed'}
            </h2>
            <Link to={wishlistSimilar.length > 0 ? '/wishlist' : '/products'} className="text-sm text-[#5F5B56] hover:text-[#202020]">
              View list
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {(wishlistSimilar.length > 0 ? wishlistSimilar : recentProducts).map((product) => (
              <ProductCard key={product.id} product={product} section="Recently Viewed" />
            ))}
          </div>
        </section>
      )}

      {/* Featured Shops */}
      <section className="bg-[#F3F0EA] border-t border-[#E6E2DC] py-16">
        <div className="max-w-[1380px] mx-auto px-4 md:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">Independent Ateliers</p>
              <h2 className="font-display text-3xl md:text-4xl font-medium">Featured Shops</h2>
            </div>
            <Link
              to="/seller/register"
              className="text-sm font-medium text-[#8C7355] hover:text-[#202020]"
            >
              Apply to open your storefront
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredShops.map((shop) => (
              <Link
                key={shop.id}
                to={`/shop/${shop.slug}`}
                className="bg-white border border-[#E6E2DC] p-6 flex flex-col justify-between hover:border-[#8C7355] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#77736D] mb-3">
                    <span>{shop.city}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star className="w-3 h-3 fill-[#8C7355] text-[#8C7355]" />
                      {shop.rating.toFixed(1)}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-medium text-[#202020] mb-2">
                    {shop.name}
                  </h3>
                  <p className="text-sm text-[#5F5B56] line-clamp-3 leading-relaxed">
                    {shop.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#202020] mt-5">
                  Visit storefront <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
