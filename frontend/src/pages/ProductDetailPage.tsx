import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Heart,
  MessageSquare,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  Star,
  Store,
  X,
} from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { formatBDT, formatDate, getDiscountPercent, getEffectivePrice } from '../lib/format';
import { getSimilarProducts } from '../lib/recommendation';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export const ProductDetailPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const {
    products,
    shops,
    reviews,
    orders,
    wishlist,
    currentUser,
    addToCart,
    toggleWishlist,
    recordProductView,
    startConversationAsync,
    submitReview,
    showToast,
  } = useVestra();

  const product = products.find((p) => p.id === productId);
  const shop = product ? shops.find((s) => s.id === product.shopId) : undefined;

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    setReviewComment('');
    setReviewError('');
    setReviewRating(5);
    if (product) {
      setSelectedSize(product.sizes[0] ?? 'One Size');
      setSelectedColor(product.colors[0] ?? 'Default');
      setActiveImg(0);
      setQty(1);
      recordProductView(product.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  const productReviews = useMemo(
    () => reviews.filter((r) => r.productId === product?.id),
    [reviews, product?.id]
  );

  const verifiedOrder = useMemo(() => {
    if (!currentUser || !product) return null;
    return orders.find(
      (o) =>
        o.customerId === currentUser.uid &&
        o.status === 'delivered' &&
        o.items.some((i) => i.productId === product.id)
    );
  }, [orders, currentUser, product]);

  const similar = useMemo(
    () => (product ? getSimilarProducts(product, products, 4) : []),
    [product, products]
  );

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center">
        <h1 className="font-display text-3xl mb-3">Piece not found</h1>
        <p className="text-sm text-[#5F5B56] mb-6">This listing may have been archived or removed.</p>
        <Link to="/products" className="px-6 py-2.5 bg-[#202020] text-white text-sm">
          Return to Marketplace
        </Link>
      </div>
    );
  }

  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const isSaved = wishlist.includes(product.id);

  const handleAdd = () => {
    if (!currentUser) {
      showToast('Please sign in to add items to your bag.');
      navigate(`/login?redirect=${encodeURIComponent(`/products/${product.id}`)}`);
      return;
    }
    addToCart(product, selectedSize, selectedColor, qty);
  };

  const handleBuyNow = () => {
    if (!currentUser) {
      showToast('Please sign in to continue to checkout.');
      navigate(`/login?redirect=${encodeURIComponent(`/products/${product.id}`)}`);
      return;
    }
    addToCart(product, selectedSize, selectedColor, qty);
    navigate('/checkout');
  };

  const handleMessageSeller = async () => {
    if (!currentUser) {
      navigate(`/login?redirect=${encodeURIComponent(`/products/${product.id}`)}`);
      return;
    }
    const convId = await startConversationAsync(product.shopId, product.id);
    if (convId) {
      navigate(`/messages?c=${encodeURIComponent(convId)}`);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (!verifiedOrder) {
      setReviewError('Only customers with a delivered order can submit a verified review.');
      return;
    }
    if (!reviewComment.trim()) {
      setReviewError('Please enter your review feedback.');
      return;
    }
    try {
      await submitReview(product.id, verifiedOrder.id, reviewRating, reviewComment);
      setReviewComment('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit review.';
      setReviewError(msg);
      showToast(msg);
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 md:px-8 py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#77736D] mb-8 flex items-center gap-2">
        <Link to="/" className="hover:text-[#202020]">Home</Link>
        <span>/</span>
        <Link to={`/categories/${product.categorySlug}`} className="hover:text-[#202020] capitalize">
          {product.categorySlug}
        </Link>
        <span>/</span>
        <span className="text-[#202020] truncate">{product.title}</span>
      </nav>

      {/* Main 2-column PDP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[3/4] max-h-[720px] w-full bg-[#F3F0EA] border border-[#E6E2DC] overflow-hidden">
            <SafeImage
              src={product.images[activeImg] || product.images[0]}
              alt={product.title}
              toneClass={product.imageTone}
              className="w-full h-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3 max-w-md">
              {product.images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  className={`aspect-[3/4] overflow-hidden border ${
                    activeImg === i ? 'border-[#202020]' : 'border-[#E6E2DC] opacity-75'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.title} view ${i + 1}`} toneClass={product.imageTone} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6 bg-white border border-[#E6E2DC] p-6 md:p-8">
          <div>
            <div className="flex items-center justify-between gap-3 text-xs text-[#77736D] mb-2">
              <Link to={`/shop/${product.shopSlug}`} className="inline-flex items-center gap-1.5 text-[#8C7355] hover:text-[#202020]">
                <Store className="w-3.5 h-3.5" />
                {product.shopName}
              </Link>
              <span className="font-mono">{product.sku}</span>
            </div>

            <h1 className="font-display text-3xl md:text-4xl font-medium text-[#202020] leading-tight">
              {product.title}
            </h1>

            <div className="flex items-center gap-4 mt-3">
              <div className="flex items-baseline gap-2.5 font-mono tabular-nums">
                <span className="text-2xl font-medium text-[#202020]">{formatBDT(effectivePrice)}</span>
                {discountPct > 0 && (
                  <>
                    <span className="text-sm text-[#77736D] line-through">{formatBDT(product.price)}</span>
                    <span className="text-xs text-[#8C7355]">Save {discountPct}%</span>
                  </>
                )}
              </div>
              <span className="text-xs text-[#5F5B56] inline-flex items-center gap-1 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#8C7355] text-[#8C7355]" />
                {product.rating.toFixed(1)} · {product.reviewCount} reviews
              </span>
            </div>
          </div>

          <p className="text-sm text-[#5F5B56] leading-relaxed">{product.description}</p>

          <div className="border-t border-[#E6E2DC] pt-5 space-y-5">
            {/* Color Selection */}
            <div>
              <span className="block text-xs font-medium text-[#202020] mb-2">
                Color: <span className="text-[#5F5B56] font-normal">{selectedColor}</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`px-3.5 py-2 text-xs border transition-colors ${
                      selectedColor === c
                        ? 'bg-[#202020] text-white border-[#202020]'
                        : 'bg-white border-[#E6E2DC] text-[#5F5B56] hover:border-[#202020]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Size Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#202020]">
                  Size: <span className="text-[#5F5B56] font-normal">{selectedSize}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs text-[#8C7355] hover:text-[#202020]"
                >
                  <Ruler className="w-3.5 h-3.5" /> Size guide
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`min-w-[48px] px-3 py-2 text-xs border transition-colors ${
                      selectedSize === s
                        ? 'bg-[#202020] text-white border-[#202020]'
                        : 'bg-white border-[#E6E2DC] text-[#5F5B56] hover:border-[#202020]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity & Stock */}
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center border border-[#E6E2DC]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-9 h-9 flex items-center justify-center hover:bg-[#F3F0EA]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-mono tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  aria-label="Increase quantity"
                  className="w-9 h-9 flex items-center justify-center hover:bg-[#F3F0EA]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className={`text-xs ${product.stock <= 5 ? 'text-[#8A5A1A]' : 'text-[#2F5E41]'}`}>
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={handleAdd}
                className="w-full py-3.5 bg-[#202020] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#3A3835] transition-colors disabled:opacity-40"
              >
                <ShoppingBag className="w-4 h-4" />
                Add to Bag — {formatBDT(effectivePrice * qty)}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={handleBuyNow}
                  className="py-3 border border-[#202020] text-[#202020] text-sm font-medium hover:bg-[#F3F0EA] transition-colors disabled:opacity-40"
                >
                  Buy Now
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className="py-3 border border-[#E6E2DC] text-[#202020] text-sm font-medium inline-flex items-center justify-center gap-2 hover:border-[#8C7355] transition-colors"
                >
                  <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#8C7355] text-[#8C7355]' : ''}`} />
                  {isSaved ? 'Saved' : 'Wishlist'}
                </button>
              </div>
            </div>
          </div>

          {/* Specifications & Seller Card */}
          <div className="border-t border-[#E6E2DC] pt-5 space-y-2 text-xs text-[#5F5B56]">
            <p><strong className="text-[#202020]">Material:</strong> {product.material}</p>
            <p><strong className="text-[#202020]">Styles:</strong> {product.styles.join(' · ')}</p>
            {shop && (
              <div className="pt-3 mt-3 border-t border-[#E6E2DC] flex items-center justify-between gap-4">
                <div>
                  <Link to={`/shop/${shop.slug}`} className="font-medium text-sm text-[#202020] hover:text-[#8C7355]">
                    {shop.name}
                  </Link>
                  <p className="text-xs text-[#77736D]">{shop.city} · {shop.rating.toFixed(1)} rating</p>
                </div>
                <button
                  type="button"
                  onClick={handleMessageSeller}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#E6E2DC] text-xs font-medium text-[#202020] hover:border-[#8C7355]"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Inquire
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-20 border-t border-[#E6E2DC] pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-medium mb-2">Verified Reviews</h2>
            <p className="text-sm text-[#5F5B56] mb-6">
              Reviews are restricted to customers with verified delivered purchases.
            </p>
            <form onSubmit={handleReviewSubmit} className="bg-white border border-[#E6E2DC] p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#202020] mb-1.5">Rating</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setReviewRating(n)}
                      aria-label={`Rate ${n} stars`}
                      className="p-1"
                    >
                      <Star className={`w-5 h-5 ${n <= reviewRating ? 'fill-[#8C7355] text-[#8C7355]' : 'text-[#CFC9BE]'}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="review-comment" className="block text-xs font-medium text-[#202020] mb-1.5">
                  Your Review
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={verifiedOrder ? 'Share fit, fabric, and tailoring details...' : 'Complete a purchase to leave a verified review.'}
                  className="w-full border border-[#E6E2DC] p-3 text-sm focus:outline-none focus:border-[#8C7355]"
                />
              </div>
              {reviewError && <p className="text-xs text-[#8C2D2D]">{reviewError}</p>}
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#202020] text-white text-xs font-medium hover:bg-[#3A3835]"
              >
                Submit Review
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-5">
            {productReviews.length === 0 ? (
              <p className="text-sm text-[#77736D] py-8">No reviews yet for this piece.</p>
            ) : (
              productReviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-[#E6E2DC] p-6">
                  <div className="flex items-center justify-between text-xs text-[#77736D] mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#202020]">{rev.authorName}</span>
                      {rev.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-[#2F5E41]">
                          <Check className="w-3 h-3" /> Verified purchase
                        </span>
                      )}
                    </div>
                    <span>{formatDate(rev.createdAt)}</span>
                  </div>
                  <div className="flex gap-0.5 mb-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className={`w-3.5 h-3.5 ${n <= rev.rating ? 'fill-[#8C7355] text-[#8C7355]' : 'text-[#E6E2DC]'}`} />
                    ))}
                  </div>
                  <p className="text-sm text-[#5F5B56] leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Similar Recommendations */}
      <section className="mt-20 border-t border-[#E6E2DC] pt-12">
        <h2 className="font-display text-3xl font-medium mb-8">Similar Pieces</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {similar.map(({ product: sim, primaryReason }) => (
            <ProductCard key={sim.id} product={sim} reason={primaryReason} section="Similar Pieces" />
          ))}
        </div>
      </section>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close size guide"
            onClick={() => setSizeGuideOpen(false)}
            className="fixed inset-0 bg-black/45"
          />
          <div className="relative z-10 bg-white border border-[#E6E2DC] max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-2xl font-medium">Size Guide</h3>
              <button type="button" onClick={() => setSizeGuideOpen(false)} aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <table className="w-full text-xs text-left border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#E6E2DC] text-[#77736D]">
                  <th className="py-2">Size</th>
                  <th className="py-2">Chest (in)</th>
                  <th className="py-2">Waist (in)</th>
                  <th className="py-2">Length (in)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2DC] text-[#202020]">
                {[
                  ['XS', '34–36', '26–28', '26'],
                  ['S', '36–38', '28–30', '27'],
                  ['M', '38–40', '30–32', '28'],
                  ['L', '40–42', '32–34', '29'],
                  ['XL', '42–44', '34–36', '30'],
                ].map((row) => (
                  <tr key={row[0]}>
                    <td className="py-2 font-medium">{row[0]}</td>
                    <td className="py-2">{row[1]}</td>
                    <td className="py-2">{row[2]}</td>
                    <td className="py-2">{row[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
