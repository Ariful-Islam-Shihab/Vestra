import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star, ThumbsDown } from 'lucide-react';
import type { Product } from '../types/vestra';
import { formatBDT, getDiscountPercent, getEffectivePrice } from '../lib/format';
import { useVestra } from '../context/VestraContext';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  reason?: string;
  section?: string;
  showDislike?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  reason,
  section,
  showDislike = false,
}) => {
  const { wishlist, toggleWishlist, recordRecommendationEvent, dislikeRecommendation } = useVestra();
  const isSaved = wishlist.includes(product.id);
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);

  const handleNavigate = () => {
    if (section) {
      recordRecommendationEvent(product.id, section, 'click');
    }
  };

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] w-full bg-[#F3F0EA] overflow-hidden border border-[#E6E2DC]/70">
        <Link
          to={`/products/${product.id}`}
          onClick={handleNavigate}
          className="block w-full h-full"
          aria-label={`View ${product.title}`}
        >
          <SafeImage
            src={product.images[0]}
            alt={product.title}
            toneClass={product.imageTone}
            fallbackLabel={product.title}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={isSaved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
            className="w-9 h-9 bg-white/92 backdrop-blur-xs border border-[#E6E2DC] flex items-center justify-center text-[#202020] hover:border-[#8C7355] hover:text-[#8C7355] transition-colors"
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#8C7355] text-[#8C7355]' : ''}`} />
          </button>
          {showDislike && (
            <button
              type="button"
              onClick={() => dislikeRecommendation(product.id)}
              aria-label={`Show fewer recommendations like ${product.title}`}
              title="Show fewer like this"
              className="w-9 h-9 bg-white/92 backdrop-blur-xs border border-[#E6E2DC] flex items-center justify-center text-[#5F5B56] hover:text-[#8C2D2D] hover:border-[#8C2D2D] transition-colors"
            >
              <ThumbsDown className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {discountPct > 0 && (
          <span className="absolute bottom-2.5 left-2.5 bg-[#202020] text-white text-[11px] font-medium px-2 py-0.5 tabular-nums tracking-wide">
            −{discountPct}%
          </span>
        )}
      </div>

      <div className="pt-3 flex flex-col flex-1 gap-1">
        <div className="flex items-center justify-between gap-2 text-[12px] text-[#77736D]">
          <Link
            to={`/shop/${product.shopSlug}`}
            className="hover:text-[#202020] transition-colors truncate"
          >
            {product.shopName}
          </Link>
          <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
            <Star className="w-3 h-3 fill-[#8C7355] text-[#8C7355]" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          to={`/products/${product.id}`}
          onClick={handleNavigate}
          className="text-[14px] font-medium text-[#202020] leading-snug line-clamp-1 group-hover:text-[#8C7355] transition-colors"
        >
          {product.title}
        </Link>

        <div className="flex items-baseline gap-2 mt-0.5 font-mono text-[13px] tabular-nums">
          <span className="font-medium text-[#202020]">{formatBDT(effectivePrice)}</span>
          {discountPct > 0 && (
            <span className="text-[#77736D] line-through text-[12px]">
              {formatBDT(product.price)}
            </span>
          )}
        </div>

        {reason && (
          <p className="text-[12px] text-[#8C7355] mt-1 line-clamp-1">{reason}</p>
        )}
      </div>
    </article>
  );
};
