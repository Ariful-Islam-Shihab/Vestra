import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { formatBDT } from '../lib/format';
import { SafeImage } from '../components/SafeImage';

export const CartPage: React.FC = () => {
  const { cart, products, updateCartQty, updateCartVariant, removeFromCart, validateCoupon } = useVestra();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState('');

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const liveCoupon = useMemo(
    () => (appliedCouponCode ? validateCoupon(appliedCouponCode, subtotal) : null),
    [appliedCouponCode, subtotal, validateCoupon]
  );

  const appliedCoupon =
    liveCoupon && liveCoupon.valid && liveCoupon.coupon
      ? { code: liveCoupon.coupon.code, discount: liveCoupon.discount, message: liveCoupon.message }
      : null;

  const shipping = subtotal === 0 || subtotal >= 5000 ? 0 : 120;
  const discount = appliedCoupon ? Math.min(subtotal, appliedCoupon.discount) : 0;
  const total = Math.max(0, subtotal - discount + shipping);

  const groupedByShop = useMemo(() => {
    const map = new Map<string, { shopName: string; shopSlug: string; items: typeof cart }>();
    for (const item of cart) {
      if (!map.has(item.shopId)) {
        map.set(item.shopId, { shopName: item.shopName, shopSlug: item.shopSlug, items: [] });
      }
      map.get(item.shopId)!.items.push(item);
    }
    return Array.from(map.values());
  }, [cart]);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateCoupon(couponInput, subtotal);
    setCouponMsg(res.message);
    if (res.valid && res.coupon) {
      setAppliedCouponCode(res.coupon.code);
    } else {
      setAppliedCouponCode(null);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <h1 className="font-display text-4xl font-medium mb-3">Your bag is empty</h1>
        <p className="text-sm text-[#5F5B56] mb-8">
          Explore pieces from our independent fashion studios and add items from multiple shops in one checkout.
        </p>
        <Link to="/products" className="inline-flex items-center gap-2 px-7 py-3 bg-[#202020] text-white text-sm font-medium">
          Explore Marketplace <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-12">
      <div className="border-b border-[#E6E2DC] pb-6 mb-10">
        <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">
          Multi-Vendor Bag · {groupedByShop.length} shop{groupedByShop.length > 1 ? 's' : ''}
        </p>
        <h1 className="font-display text-4xl font-medium">Shopping Bag</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 space-y-8">
          {groupedByShop.map((group) => (
            <section key={group.shopSlug} className="bg-white border border-[#E6E2DC] p-6">
              <div className="flex items-center justify-between border-b border-[#E6E2DC] pb-3 mb-5">
                <Link to={`/shop/${group.shopSlug}`} className="font-display text-2xl font-medium hover:text-[#8C7355]">
                  {group.shopName}
                </Link>
                <span className="text-xs text-[#77736D]">
                  Separate fulfillment order created at checkout
                </span>
              </div>

              <div className="divide-y divide-[#E6E2DC]">
                {group.items.map((item) => {
                  const sourceProd = products.find((p) => p.id === item.productId);
                  const sizeOptions = sourceProd?.sizes?.length ? sourceProd.sizes : [item.size];
                  const colorOptions = sourceProd?.colors?.length ? sourceProd.colors : [item.color];
                  return (
                  <div key={item.id} className="py-5 first:pt-0 last:pb-0 flex gap-5">
                    <Link to={`/products/${item.productId}`} className="w-24 h-32 shrink-0 bg-[#F3F0EA] overflow-hidden border border-[#E6E2DC]">
                      <SafeImage src={item.image} alt={item.title} />
                    </Link>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <Link to={`/products/${item.productId}`} className="text-sm font-medium text-[#202020] hover:text-[#8C7355]">
                          {item.title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-[#5F5B56]">
                          <label className="inline-flex items-center gap-1.5">
                            <span>Size</span>
                            <select
                              value={item.size}
                              onChange={(e) => updateCartVariant(item.id, { size: e.target.value })}
                              className="border border-[#E6E2DC] bg-[#FAF9F6] px-2 py-1 text-xs text-[#202020] focus:outline-none focus:border-[#8C7355]"
                            >
                              {sizeOptions.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </label>
                          <label className="inline-flex items-center gap-1.5">
                            <span>Color</span>
                            <select
                              value={item.color}
                              onChange={(e) => updateCartVariant(item.id, { color: e.target.value })}
                              className="border border-[#E6E2DC] bg-[#FAF9F6] px-2 py-1 text-xs text-[#202020] focus:outline-none focus:border-[#8C7355]"
                            >
                              {colorOptions.map((c) => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 mt-4">
                        <div className="inline-flex items-center border border-[#E6E2DC]">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, item.quantity - 1)}
                            aria-label={`Decrease quantity for ${item.title}`}
                            className="w-8 h-8 flex items-center justify-center hover:bg-[#F3F0EA]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-9 text-center text-xs font-mono tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, item.quantity + 1)}
                            aria-label={`Increase quantity for ${item.title}`}
                            className="w-8 h-8 flex items-center justify-center hover:bg-[#F3F0EA]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className="font-mono text-sm tabular-nums font-medium">
                            {formatBDT(item.unitPrice * item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            aria-label={`Remove ${item.title}`}
                            className="text-[#77736D] hover:text-[#8C2D2D]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4 bg-white border border-[#E6E2DC] p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-medium">Order Summary</h2>

          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label htmlFor="coupon-code" className="text-xs font-medium text-[#5F5B56]">
              Promo Code
            </label>
            <div className="flex gap-2">
              <input
                id="coupon-code"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="VESTRA10"
                className="flex-1 border border-[#E6E2DC] px-3 py-2 text-sm uppercase font-mono focus:outline-none focus:border-[#8C7355]"
              />
              <button
                type="submit"
                className="px-4 py-2 border border-[#202020] text-xs font-medium hover:bg-[#202020] hover:text-white transition-colors"
              >
                Apply
              </button>
            </div>
            {(liveCoupon?.message || couponMsg) && (
              <p className={`text-xs ${appliedCoupon ? 'text-[#2F5E41]' : 'text-[#8C2D2D]'}`}>
                {liveCoupon ? liveCoupon.message : couponMsg}
              </p>
            )}
          </form>

          <div className="border-t border-[#E6E2DC] pt-4 space-y-2.5 text-sm">
            <div className="flex justify-between text-[#5F5B56]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums text-[#202020]">{formatBDT(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#2F5E41]">
                <span>Discount ({appliedCoupon?.code})</span>
                <span className="font-mono tabular-nums">−{formatBDT(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5F5B56]">
              <span>Shipping</span>
              <span className="font-mono tabular-nums text-[#202020]">
                {shipping === 0 ? 'Free' : formatBDT(shipping)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E6E2DC] text-base font-medium">
              <span>Total</span>
              <span className="font-mono tabular-nums">{formatBDT(total)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate('/checkout', { state: { couponCode: appliedCoupon?.code ?? '' } })
            }
            className="w-full py-3.5 bg-[#202020] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#3A3835] transition-colors"
          >
            Proceed to Checkout <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-[#77736D] leading-relaxed">
            Try promo codes <span className="font-mono">VESTRA10</span>, <span className="font-mono">WELCOME15</span>, or <span className="font-mono">LOOM500</span>. Free delivery on orders above ৳5,000.
          </p>
        </aside>
      </div>
    </div>
  );
};
