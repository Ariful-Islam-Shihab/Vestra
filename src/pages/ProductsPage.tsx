import React, { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { getEffectivePrice } from '../lib/format';
import { ProductCard } from '../components/ProductCard';

export const ProductsPage: React.FC = () => {
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, categories, shops } = useVestra();

  const initialQuery = searchParams.get('q') ?? '';
  const initialSort = searchParams.get('sort') ?? 'popular';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(categorySlug ?? searchParams.get('category') ?? 'all');
  const [selectedGender, setSelectedGender] = useState(searchParams.get('gender') ?? 'all');
  const [selectedShop, setSelectedShop] = useState('all');
  const [selectedColor, setSelectedColor] = useState('all');
  const [maxPrice, setMaxPrice] = useState<number>(20000);
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState(initialSort);
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(16);

  const effectiveCategory = categorySlug ?? selectedCategory;

  const colors = ['Black', 'White', 'Beige', 'Gray', 'Blue', 'Brown', 'Pastels'];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => p.status === 'active')
      .filter((p) => {
        if (effectiveCategory !== 'all' && p.categorySlug !== effectiveCategory) return false;
        if (selectedGender !== 'all' && p.gender !== selectedGender) return false;
        if (selectedShop !== 'all' && p.shopSlug !== selectedShop) return false;
        if (selectedColor !== 'all' && !p.colors.includes(selectedColor)) return false;
        if (getEffectivePrice(p) > maxPrice) return false;
        if (p.rating < minRating) return false;
        if (q) {
          const haystack = `${p.title} ${p.description} ${p.shopName} ${p.categorySlug} ${p.subcategory} ${p.styles.join(' ')} ${p.colors.join(' ')}`.toLowerCase();
          return haystack.includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return getEffectivePrice(a) - getEffectivePrice(b);
        if (sortBy === 'price_desc') return getEffectivePrice(b) - getEffectivePrice(a);
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
        return b.salesCount - a.salesCount;
      });
  }, [products, effectiveCategory, selectedGender, selectedShop, selectedColor, maxPrice, minRating, query, sortBy]);

  const displayedProducts = useMemo(() => {
    if (sortBy !== 'popular' || selectedShop !== 'all' || filtered.length <= 1) return filtered;
    const buckets = new Map<string, typeof filtered>();
    for (const item of filtered) {
      const list = buckets.get(item.shopId) ?? [];
      list.push(item);
      buckets.set(item.shopId, list);
    }
    const queues = Array.from(buckets.values());
    const interleaved: typeof filtered = [];
    let added = true;
    while (added) {
      added = false;
      for (const q of queues) {
        const next = q.shift();
        if (next) {
          interleaved.push(next);
          added = true;
        }
      }
    }
    return interleaved;
  }, [filtered, sortBy, selectedShop]);

  const activeCategoryMeta = categories.find((c) => c.slug === effectiveCategory);

  const clearFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedGender('all');
    setSelectedShop('all');
    setSelectedColor('all');
    setMaxPrice(20000);
    setMinRating(0);
    setSearchParams({});
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 md:px-8 py-12">
      <div className="border-b border-[#E6E2DC] pb-8 mb-8">
        <p className="text-xs tracking-[0.14em] text-[#77736D] mb-2">
          Centralized Marketplace · {filtered.length} pieces
        </p>
        <h1 className="font-display text-4xl md:text-5xl font-medium text-[#202020]">
          {activeCategoryMeta ? activeCategoryMeta.name : 'All Collections'}
        </h1>
        {activeCategoryMeta && (
          <p className="text-sm text-[#5F5B56] mt-2 max-w-xl">{activeCategoryMeta.description}</p>
        )}

        {/* Toolbar */}
        <div className="mt-6 flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#77736D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search across all approved shops..."
              aria-label="Filter products by keyword"
              className="w-full bg-white border border-[#E6E2DC] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#8C7355]"
            />
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#E6E2DC] text-sm hover:border-[#202020] transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>

            <label className="inline-flex items-center gap-2 text-sm text-[#5F5B56]">
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
                className="bg-white border border-[#E6E2DC] px-3 py-2.5 text-sm text-[#202020] focus:outline-none focus:border-[#8C7355]"
              >
                <option value="popular">Popular</option>
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-10">
        {/* Sidebar Filters */}
        <aside className={`${showFilters ? 'block' : 'hidden'} lg:block w-full lg:w-60 shrink-0 space-y-7`}>
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-xs font-semibold tracking-wider text-[#202020]">
              Refine Discovery
            </h2>
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs text-[#8C7355] hover:text-[#202020] inline-flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Reset
            </button>
          </div>

          {!categorySlug && (
            <div>
              <h3 className="font-sans text-xs font-medium text-[#5F5B56] mb-2.5">Category</h3>
              <div className="space-y-1.5 text-sm">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`block w-full text-left py-1 ${selectedCategory === 'all' ? 'font-medium text-[#202020]' : 'text-[#5F5B56] hover:text-[#202020]'}`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`block w-full text-left py-1 ${selectedCategory === cat.slug ? 'font-medium text-[#202020]' : 'text-[#5F5B56] hover:text-[#202020]'}`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="font-sans text-xs font-medium text-[#5F5B56] mb-2.5">Collection</h3>
            <div className="flex flex-wrap gap-2">
              {['all', 'women', 'men', 'kids', 'unisex'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGender(g)}
                  className={`px-3 py-1.5 text-xs capitalize border transition-colors ${
                    selectedGender === g
                      ? 'bg-[#202020] text-white border-[#202020]'
                      : 'bg-white text-[#5F5B56] border-[#E6E2DC] hover:border-[#202020]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-sans text-xs font-medium text-[#5F5B56] mb-2.5">Shop / Atelier</h3>
            <select
              value={selectedShop}
              onChange={(e) => setSelectedShop(e.target.value)}
              aria-label="Filter by shop"
              className="w-full bg-white border border-[#E6E2DC] px-3 py-2 text-sm"
            >
              <option value="all">All Approved Shops</option>
              {shops.filter((s) => s.status === 'active').map((shop) => (
                <option key={shop.id} value={shop.slug}>
                  {shop.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <h3 className="font-sans text-xs font-medium text-[#5F5B56] mb-2.5">Color</h3>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedColor('all')}
                className={`px-2.5 py-1 text-xs border ${selectedColor === 'all' ? 'bg-[#202020] text-white border-[#202020]' : 'bg-white border-[#E6E2DC] text-[#5F5B56]'}`}
              >
                Any
              </button>
              {colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedColor(c)}
                  className={`px-2.5 py-1 text-xs border ${selectedColor === c ? 'bg-[#202020] text-white border-[#202020]' : 'bg-white border-[#E6E2DC] text-[#5F5B56]'}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-[#5F5B56] font-medium">Max Price</span>
              <span className="font-mono tabular-nums text-[#202020]">৳{maxPrice.toLocaleString('en-US')}</span>
            </div>
            <input
              type="range"
              min={1000}
              max={20000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              aria-label="Maximum price filter"
              className="w-full accent-[#202020]"
            />
          </div>

          <div>
            <h3 className="font-sans text-xs font-medium text-[#5F5B56] mb-2">Minimum Rating</h3>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              aria-label="Minimum rating filter"
              className="w-full bg-white border border-[#E6E2DC] px-3 py-2 text-sm"
            >
              <option value={0}>Any rating</option>
              <option value={4.5}>4.5 stars & up</option>
              <option value={4.8}>4.8 stars & up</option>
            </select>
          </div>
        </aside>

        {/* Grid */}
        <div className="flex-1 min-w-0">
          {filtered.length === 0 ? (
            <div className="bg-white border border-[#E6E2DC] p-12 text-center">
              <h2 className="font-display text-2xl mb-2">No matching pieces</h2>
              <p className="text-sm text-[#5F5B56] mb-6">
                Try clearing a filter or searching with broader keywords.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-5 py-2.5 bg-[#202020] text-white text-sm"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
                {displayedProducts.slice(0, visibleCount).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {filtered.length > visibleCount && (
                <div className="mt-12 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 12)}
                    className="px-8 py-3 border border-[#202020] text-sm font-medium hover:bg-[#202020] hover:text-white transition-colors"
                  >
                    Load more pieces ({filtered.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
