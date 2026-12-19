import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search, Star, Store, ArrowRight } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { SafeImage } from '../components/SafeImage';

export const ShopsDirectoryPage: React.FC = () => {
  const { shops, products } = useVestra();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const activeShops = useMemo(
    () => shops.filter((s) => s.status === 'active'),
    [shops]
  );

  const shopCategories = useMemo(() => {
    const cats = Array.from(new Set(activeShops.map((s) => s.category)));
    return ['all', ...cats];
  }, [activeShops]);

  const filteredShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeShops.filter((s) => {
      if (selectedCategory !== 'all' && s.category !== selectedCategory) return false;
      if (q) {
        const hay = `${s.name} ${s.slug} ${s.category} ${s.city} ${s.description}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [activeShops, query, selectedCategory]);

  return (
    <div className="max-w-[1380px] mx-auto px-4 md:px-8 py-12">
      <div className="border-b border-[#E6E2DC] pb-8 mb-10">
        <p className="text-xs tracking-[0.14em] text-[#8C7355] inline-flex items-center gap-1.5 mb-2">
          <Store className="w-3.5 h-3.5" />
          Verified Independent Ateliers
        </p>
        <h1 className="font-display text-4xl md:text-5xl font-medium text-[#202020]">
          Explore Shops
        </h1>
        <p className="text-sm text-[#5F5B56] mt-2 max-w-2xl">
          Search verified VESTRA shops and visit each owner&apos;s storefront to browse their organized collections, policies, and direct messaging.
        </p>

        <div className="mt-6 flex flex-col md:flex-row gap-3 md:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#77736D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search shops by name, city, or specialty..."
              aria-label="Search shops"
              className="w-full bg-white border border-[#E6E2DC] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#8C7355]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {shopCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs font-medium border transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#202020] text-white border-[#202020]'
                    : 'bg-white border-[#E6E2DC] text-[#5F5B56] hover:border-[#202020]'
                }`}
              >
                {cat === 'all' ? 'All Shops' : cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredShops.length === 0 ? (
        <div className="bg-white border border-[#E6E2DC] p-12 text-center space-y-3">
          <p className="font-display text-2xl text-[#202020]">No matching shops found</p>
          <p className="text-sm text-[#5F5B56]">Try searching a different atelier name or clearing filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('all');
            }}
            className="px-5 py-2 bg-[#202020] text-white text-xs font-medium"
          >
            Reset Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredShops.map((shop) => {
            const shopProducts = products.filter(
              (p) => p.shopId === shop.id && p.status === 'active'
            );
            return (
              <Link
                key={shop.id}
                to={`/shop/${shop.slug}`}
                className="group bg-white border border-[#E6E2DC] hover:border-[#8C7355] transition-colors flex flex-col overflow-hidden"
              >
                <div className="relative h-48 bg-[#F3F0EA] overflow-hidden">
                  <SafeImage
                    src={shop.bannerUrl}
                    alt={shop.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 text-[11px] bg-white/95 text-[#202020] px-2.5 py-1 font-medium">
                    {shop.category}
                  </span>
                  <span className="absolute bottom-3 right-3 text-[11px] bg-[#202020]/85 text-white px-2.5 py-1 font-mono tabular-nums">
                    {shopProducts.length} items
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-2xl font-medium text-[#202020] group-hover:text-[#8C7355] transition-colors">
                      {shop.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-[#202020] shrink-0 pt-1">
                      <Star className="w-3.5 h-3.5 fill-[#8C7355] text-[#8C7355]" />
                      {shop.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-[#77736D] inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {shop.city} · {shop.reviewCount} reviews
                  </p>
                  <p className="text-sm text-[#5F5B56] line-clamp-2 leading-relaxed mt-1">
                    {shop.description}
                  </p>
                  {shopProducts.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-3 mt-auto">
                      {shopProducts.slice(0, 3).map((p) => (
                        <div key={p.id} className="aspect-[3/4] bg-[#F3F0EA] overflow-hidden">
                          <SafeImage
                            src={p.images[0]}
                            alt={p.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="pt-3 flex items-center justify-between text-xs font-medium text-[#202020] group-hover:text-[#8C7355]">
                    <span>Visit Storefront</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
