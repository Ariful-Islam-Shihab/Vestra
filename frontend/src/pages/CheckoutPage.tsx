import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Info } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { formatBDT } from '../lib/format';
import type { PaymentMethod } from '../types/vestra';

export const CheckoutPage: React.FC = () => {
  const { cart, currentUser, validateCoupon, placeOrder } = useVestra();
  const navigate = useNavigate();
  const location = useLocation();
  const initialCoupon = (location.state as { couponCode?: string } | null)?.couponCode ?? '';

  const defaultAddr = currentUser?.addresses?.[0];
  const [customerName, setCustomerName] = useState(defaultAddr?.fullName || currentUser?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(defaultAddr?.phone || currentUser?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(defaultAddr?.address || '');
  const [city, setCity] = useState(defaultAddr?.city || 'Dhaka');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || '1205');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!currentUser) return;
    const addr = currentUser.addresses?.[0];
    setCustomerName((prev) => prev || addr?.fullName || currentUser.displayName || '');
    setCustomerPhone((prev) => prev || addr?.phone || currentUser.phone || '');
    setShippingAddress((prev) => prev || addr?.address || '');
    if (addr?.city) setCity(addr.city);
    if (addr?.postalCode) setPostalCode(addr.postalCode);
  }, [currentUser]);

  const subtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [cart]
  );
  const couponCheck = useMemo(
    () => (couponCode ? validateCoupon(couponCode, subtotal) : { valid: false, discount: 0, message: '' }),
    [couponCode, subtotal, validateCoupon]
  );
  const discount = couponCheck.valid ? couponCheck.discount : 0;
  const shipping = subtotal >= 5000 ? 0 : 120;
  const total = Math.max(0, subtotal - discount + shipping);

  if (cart.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center">
        <h1 className="font-display text-3xl mb-3">Nothing to check out</h1>
        <p className="text-sm text-[#5F5B56] mb-6">Add items from the marketplace before proceeding.</p>
        <Link to="/products" className="px-6 py-3 bg-[#202020] text-white text-sm">
          Browse Marketplace
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!customerName.trim() || !customerPhone.trim() || !shippingAddress.trim() || !city.trim()) {
      setError('Please complete all required delivery fields.');
      return;
    }
    setSubmitting(true);
    try {
      const order = await placeOrder({
        fullName: customerName,
        phone: customerPhone,
        address: shippingAddress,
        customerName,
        customerPhone,
        shippingAddress,
        city,
        postalCode,
        deliveryInstructions,
        paymentMethod,
        couponCode: couponCheck.valid ? couponCode : undefined,
      });
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-12">
      <div className="border-b border-[#E6E2DC] pb-6 mb-10">
        <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">Checkout</p>
        <h1 className="font-display text-4xl font-medium">Delivery & Payment</h1>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-8">
          <section className="bg-white border border-[#E6E2DC] p-6 space-y-4">
            <h2 className="font-display text-2xl font-medium">Delivery Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="co-name" className="block text-xs font-medium mb-1.5">Full Name *</label>
                <input id="co-name" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2.5 text-sm focus:outline-none focus:border-[#8C7355]" />
              </div>
              <div>
                <label htmlFor="co-phone" className="block text-xs font-medium mb-1.5">Phone Number *</label>
                <input id="co-phone" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="+880 17XX-XXXXXX" className="w-full border border-[#E6E2DC] px-3 py-2.5 text-sm focus:outline-none focus:border-[#8C7355]" />
              </div>
            </div>
            <div>
              <label htmlFor="co-addr" className="block text-xs font-medium mb-1.5">Street Address *</label>
              <input id="co-addr" required value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} placeholder="House, Road, Area" className="w-full border border-[#E6E2DC] px-3 py-2.5 text-sm focus:outline-none focus:border-[#8C7355]" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="co-city" className="block text-xs font-medium mb-1.5">City *</label>
                <input id="co-city" required value={city} onChange={(e) => setCity(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2.5 text-sm focus:outline-none focus:border-[#8C7355]" />
              </div>
              <div>
                <label htmlFor="co-postal" className="block text-xs font-medium mb-1.5">Postal Code</label>
                <input id="co-postal" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2.5 text-sm focus:outline-none focus:border-[#8C7355]" />
              </div>
            </div>
            <div>
              <label htmlFor="co-notes" className="block text-xs font-medium mb-1.5">Delivery Instructions</label>
              <textarea id="co-notes" rows={2} value={deliveryInstructions} onChange={(e) => setDeliveryInstructions(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2.5 text-sm focus:outline-none focus:border-[#8C7355]" />
            </div>
          </section>

          <section className="bg-white border border-[#E6E2DC] p-6 space-y-4">
            <h2 className="font-display text-2xl font-medium">Payment Method</h2>
            <div className="space-y-3">
              <label className={`flex items-start gap-3 border p-4 cursor-pointer ${paymentMethod === 'cod' ? 'border-[#202020] bg-[#FAF9F6]' : 'border-[#E6E2DC]'}`}>
                <input type="radio" name="payment" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="mt-1 accent-[#202020]" />
                <div>
                  <span className="text-sm font-medium block">Cash on Delivery</span>
                  <span className="text-xs text-[#5F5B56]">Pay in cash upon simulated courier arrival.</span>
                </div>
              </label>
              <label className={`flex items-start gap-3 border p-4 cursor-pointer ${paymentMethod === 'simulated_online' ? 'border-[#202020] bg-[#FAF9F6]' : 'border-[#E6E2DC]'}`}>
                <input type="radio" name="payment" checked={paymentMethod === 'simulated_online'} onChange={() => setPaymentMethod('simulated_online')} className="mt-1 accent-[#202020]" />
                <div>
                  <span className="text-sm font-medium block">Simulated Online Payment (Demo Only)</span>
                  <span className="text-xs text-[#5F5B56]">Records payment confirmation for university demonstration. No real bank charge or card transaction occurs.</span>
                </div>
              </label>
            </div>
            <div className="flex items-start gap-2 bg-[#EFEAE1] p-3 text-xs text-[#5F5B56]">
              <Info className="w-4 h-4 text-[#8C7355] shrink-0 mt-0.5" />
              <span>This demonstration marketplace never collects real card numbers or processes real financial charges.</span>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5 bg-white border border-[#E6E2DC] p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-medium">Order Review</h2>
          <div className="divide-y divide-[#E6E2DC] max-h-64 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.id} className="py-3 flex justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-[#202020] truncate">{item.title}</p>
                  <p className="text-[#77736D]">{item.shopName} · {item.size} / {item.color} × {item.quantity}</p>
                </div>
                <span className="font-mono tabular-nums shrink-0">{formatBDT(item.unitPrice * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="co-coupon" className="block text-xs font-medium mb-1">Coupon Code</label>
            <input id="co-coupon" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="VESTRA10" className="w-full border border-[#E6E2DC] px-3 py-2 text-xs font-mono uppercase" />
            {couponCode && (
              <p className={`text-xs mt-1 ${couponCheck.valid ? 'text-[#2F5E41]' : 'text-[#8C2D2D]'}`}>{couponCheck.message}</p>
            )}
          </div>

          <div className="border-t border-[#E6E2DC] pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[#5F5B56]">
              <span>Subtotal</span><span className="font-mono tabular-nums text-[#202020]">{formatBDT(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#2F5E41]">
                <span>Discount</span><span className="font-mono tabular-nums">−{formatBDT(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5F5B56]">
              <span>Shipping</span><span className="font-mono tabular-nums text-[#202020]">{shipping === 0 ? 'Free' : formatBDT(shipping)}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E6E2DC] font-medium text-base">
              <span>Final Total</span><span className="font-mono tabular-nums">{formatBDT(total)}</span>
            </div>
          </div>

          {error && <p className="text-xs text-[#8C2D2D]">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#202020] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#3A3835] disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Confirming order...' : `Confirm Order — ${formatBDT(total)}`}
          </button>
        </aside>
      </form>
    </div>
  );
};
