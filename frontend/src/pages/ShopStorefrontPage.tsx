import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapPin, MessageSquare, Star } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export const ShopStorefrontPage: React.FC = () => {
  const { shopSlug } = useParams<{ shopSlug: string }>();
  const navigate = useNavigate();
  const { shops, products, startConversation } = useVestra();
  const [selectedCat, setSelectedCat] = useState('all');

  const shop = shops.find((s) => s.slug === shopSlug);
  const shopProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.shopSlug === shopSlug &&
          p.status === 'active' &&
          (selectedCat === 'all' || p.subcategory === selectedCat)
      ),
    [products, shopSlug, selectedCat]
  );

  const subcategories = useMemo(() => {
    const all = products.filter((p) => p.shopSlug === shopSlug && p.status === 'active');
    return Array.from(new Set(all.map((p) => p.subcategory)));
  }, [products, shopSlug]);

  if (!shop) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center">
        <h1 className="font-display text-3xl mb-3">Shop storefront not found</h1>
        <Link to="/products" className="px-6 py-2.5 bg-[#202020] text-white text-sm">
          Browse Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Editorial Banner */}
      <div className="relative h-64 md:h-80 w-full bg-[#E9E4DC] overflow-hidden">
        <SafeImage src={shop.bannerUrl} alt={shop.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent" />
        <div className="absolute inset-0 max-w-[1380px] mx-auto px-4 md:px-8 flex flex-col justify-end pb-8 text-white">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs tracking-[0.14em] text-[#E6D9C7] mb-1">
                {shop.category} · {shop.status === 'active' ? 'Verified Atelier' : 'Suspended'}
              </p>
              <h1 className="font-display text-4xl md:text-5xl font-medium">{shop.name}</h1>
              <div className="flex items-center gap-4 text-xs text-white/85 mt-2">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {shop.city}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-[#E6D9C7] text-[#E6D9C7]" />
                  {shop.rating.toFixed(1)} ({shop.reviewCount} reviews)
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const convId = startConversation(shop.id);
                if (convId) {
                  navigate(`/messages?c=${encodeURIComponent(convId)}`);
                } else {
                  navigate('/login');
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#202020] text-sm font-medium hover:bg-[#FAF9F6] self-start md:self-auto"
            >
              <MessageSquare className="w-4 h-4" />
              Message Atelier
            </button>
          </div>
        </div>
      </div>

      {/* Store Info & Products */}
      <div className="max-w-[1380px] mx-auto px-4 md:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-b border-[#E6E2DC] pb-10 mb-10">
          <div className="lg:col-span-8">
            <h2 className="font-sans text-xs font-semibold tracking-wider text-[#77736D] mb-2">
              About the Studio
            </h2>
            <p className="text-[15px] text-[#202020] leading-relaxed max-w-2xl">{shop.description}</p>
          </div>
          <div className="lg:col-span-4 text-xs text-[#5F5B56] space-y-2 border-t lg:border-t-0 lg:border-l border-[#E6E2DC] pt-4 lg:pt-0 lg:pl-6">
            <p><strong className="text-[#202020]">Contact:</strong> {shop.contactEmail}</p>
            <p><strong className="text-[#202020]">Phone:</strong> {shop.contactPhone}</p>
            <p><strong className="text-[#202020]">Policy:</strong> {shop.policies}</p>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`px-4 py-2 text-xs font-medium border transition-colors ${
              selectedCat === 'all' ? 'bg-[#202020] text-white border-[#202020]' : 'bg-white border-[#E6E2DC] text-[#5F5B56]'
            }`}
          >
            All ({products.filter((p) => p.shopSlug === shopSlug && p.status === 'active').length})
          </button>
          {subcategories.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSelectedCat(sub)}
              className={`px-4 py-2 text-xs font-medium border transition-colors ${
                selectedCat === sub ? 'bg-[#202020] text-white border-[#202020]' : 'bg-white border-[#E6E2DC] text-[#5F5B56]'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {shopProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </div>
  );
};
