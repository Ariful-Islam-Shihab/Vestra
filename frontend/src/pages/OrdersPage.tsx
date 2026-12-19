import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Package, Search, Truck } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import {
  formatBDT,
  formatDate,
  formatDateTime,
  ORDER_STATUS_LABELS,
  ORDER_TIMELINE_STEPS,
} from '../lib/format';
import { SafeImage } from '../components/SafeImage';
import { canUserViewOrder, scopeOrdersForUser } from '../lib/session';

export const OrdersPage: React.FC = () => {
  const { orders, currentUser } = useVestra();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'all' | 'active' | 'history'>('all');
  const [trackQuery, setTrackQuery] = useState('');
  const [trackError, setTrackError] = useState('');

  const visible = useMemo(() => scopeOrdersForUser(orders, currentUser), [orders, currentUser]);

  const activeStatuses = new Set(['order_placed', 'confirmed', 'processing', 'shipped', 'out_for_delivery']);
  const filtered = useMemo(() => {
    if (tab === 'active') return visible.filter((o) => activeStatuses.has(o.status));
    if (tab === 'history') return visible.filter((o) => !activeStatuses.has(o.status));
    return visible;
  }, [visible, tab]);

  const activeCount = visible.filter((o) => activeStatuses.has(o.status)).length;
  const historyCount = visible.filter((o) => !activeStatuses.has(o.status)).length;

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    const q = trackQuery.trim().toLowerCase();
    if (!q) return;
    const match = visible.find((o) => o.trackingId.toLowerCase() === q || o.id.toLowerCase() === q);
    if (match) {
      navigate(`/orders/${match.id}`);
    } else {
      setTrackError(`No parcel found with tracking ID "${trackQuery.trim()}".`);
    }
  };

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <Package className="w-9 h-9 text-[#8C7355] mx-auto stroke-[1.3]" />
        <h1 className="font-display text-4xl font-medium">Sign in to track your parcels</h1>
        <p className="text-sm text-[#5F5B56] leading-relaxed">
          Order history and live delivery tracking are private to your account.
        </p>
        <Link to="/login?redirect=/orders" className="inline-block px-6 py-3 bg-[#202020] text-white text-sm font-medium hover:bg-[#3A3835]">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-4 md:px-8 py-12">
      <div className="border-b border-[#E6E2DC] pb-6 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">Parcel Tracking & Buying History</p>
          <h1 className="font-display text-4xl font-medium">Your Orders</h1>
        </div>

        <form onSubmit={handleTrack} className="flex gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-3.5 h-3.5 text-[#77736D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={trackQuery}
              onChange={(e) => setTrackQuery(e.target.value)}
              placeholder="Track ID (e.g. VST-408211)"
              aria-label="Track parcel by ID"
              className="w-full bg-white border border-[#E6E2DC] pl-8 pr-3 py-2 text-xs font-mono uppercase focus:outline-none focus:border-[#8C7355]"
            />
          </div>
          <button type="submit" className="px-4 py-2 bg-[#202020] text-white text-xs font-medium whitespace-nowrap">
            Track
          </button>
        </form>
      </div>
      {trackError && <p className="text-xs text-[#8C2D2D] -mt-5 mb-5">{trackError}</p>}

      <div className="flex flex-wrap gap-2 mb-6">
        <button
          type="button"
          onClick={() => setTab('all')}
          className={`px-4 py-2 text-xs font-medium border ${tab === 'all' ? 'bg-[#202020] text-white border-[#202020]' : 'bg-white border-[#E6E2DC] text-[#5F5B56]'}`}
        >
          All ({visible.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`px-4 py-2 text-xs font-medium border ${tab === 'active' ? 'bg-[#202020] text-white border-[#202020]' : 'bg-white border-[#E6E2DC] text-[#5F5B56]'}`}
        >
          Active Parcels ({activeCount})
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`px-4 py-2 text-xs font-medium border ${tab === 'history' ? 'bg-[#202020] text-white border-[#202020]' : 'bg-white border-[#E6E2DC] text-[#5F5B56]'}`}
        >
          Past Buying History ({historyCount})
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E6E2DC] p-12 text-center">
          <Package className="w-8 h-8 text-[#8C7355] mx-auto mb-3 stroke-[1.3]" />
          <p className="text-sm text-[#5F5B56] mb-5">
            {tab === 'active' ? 'No active parcels in transit.' : tab === 'history' ? 'No completed orders yet.' : 'No orders placed yet under this account.'}
          </p>
          <Link to="/products" className="px-6 py-2.5 bg-[#202020] text-white text-sm">
            Shop Marketplace
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="block bg-white border border-[#E6E2DC] p-6 hover:border-[#8C7355] transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E6E2DC]">
                <div className="flex items-center gap-3 text-xs text-[#77736D]">
                  <span className="font-mono font-medium text-[#202020]">{order.trackingId}</span>
                  <span>·</span>
                  <span>{formatDate(order.createdAt)}</span>
                  <span>·</span>
                  <span>{order.itemsCount} item{order.itemsCount > 1 ? 's' : ''}</span>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span className="text-[#8C7355] font-medium">{ORDER_STATUS_LABELS[order.status]}</span>
                  <span className="font-mono tabular-nums text-sm font-medium text-[#202020]">
                    {formatBDT(order.totalAmount)}
                  </span>
                </div>
              </div>
              <div className="pt-4 flex items-center gap-3 overflow-x-auto">
                {order.items.slice(0, 4).map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="flex items-center gap-3 shrink-0 pr-4">
                    <div className="w-12 h-16 bg-[#F3F0EA] border border-[#E6E2DC] overflow-hidden">
                      <SafeImage src={item.image} alt={item.title} />
                    </div>
                    <div className="text-xs">
                      <p className="font-medium text-[#202020] max-w-[180px] truncate">{item.title}</p>
                      <p className="text-[#77736D]">{item.shopName}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export const OrderDetailPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const { orders, sellerOrders, currentUser, sessionGuestOrderIds, requestCustomerOrderAction } = useVestra();
  const order = orders.find((o) => o.id === orderId);

  if (!order || !canUserViewOrder(order, sellerOrders, currentUser, sessionGuestOrderIds)) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl mb-2">
          {!order ? 'Order not found' : 'Sign in to view this order'}
        </h1>
        <p className="text-sm text-[#5F5B56]">
          {!order
            ? 'The order ID could not be located.'
            : 'This order belongs to another account. Sign in with the purchasing account to inspect tracking details.'}
        </p>
        <Link to={!order ? '/orders' : '/login'} className="inline-block px-6 py-2.5 bg-[#202020] text-white text-sm">
          {!order ? 'Back to Orders' : 'Sign In'}
        </Link>
      </div>
    );
  }

  const splitOrders = sellerOrders.filter((so) => so.orderId === order.id);
  const activeStepIdx = ORDER_TIMELINE_STEPS.indexOf(order.status);

  return (
    <div className="max-w-[1100px] mx-auto px-4 md:px-8 py-12 space-y-10">
      <div>
        <Link to="/orders" className="inline-flex items-center gap-1.5 text-xs text-[#5F5B56] hover:text-[#202020] mb-4">
          <ArrowLeft className="w-3.5 h-3.5" /> All Orders
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E2DC] pb-6">
          <div>
            <p className="text-xs text-[#77736D] mb-1">Tracking ID · Simulated Courier Integration</p>
            <h1 className="font-display text-4xl font-medium font-mono">{order.trackingId}</h1>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-sm font-medium text-[#8C7355]">{ORDER_STATUS_LABELS[order.status]}</p>
            <p className="text-xs text-[#77736D]">Placed {formatDateTime(order.createdAt)}</p>
          </div>
        </div>
      </div>

      {/* Visual Progress Bar */}
      {activeStepIdx >= 0 && (
        <section className="bg-white border border-[#E6E2DC] p-6">
          <h2 className="font-sans text-xs font-semibold tracking-wider text-[#77736D] mb-5 inline-flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#8C7355]" /> Simulated Delivery Progress
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {ORDER_TIMELINE_STEPS.map((step, idx) => {
              const done = idx <= activeStepIdx;
              return (
                <div key={step} className="space-y-2">
                  <div className={`h-1.5 w-full ${done ? 'bg-[#202020]' : 'bg-[#E6E2DC]'}`} />
                  <p className={`text-xs ${done ? 'font-medium text-[#202020]' : 'text-[#77736D]'}`}>
                    {ORDER_STATUS_LABELS[step]}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Tracking Events & Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E6E2DC] p-6">
            <h2 className="font-display text-2xl font-medium mb-4">Fulfillment Split by Atelier</h2>
            <div className="space-y-5">
              {splitOrders.map((so) => (
                <div key={so.id} className="border border-[#E6E2DC] p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#202020]">{so.shopName}</span>
                    <span className="text-[#8C7355]">{ORDER_STATUS_LABELS[so.status]}</span>
                  </div>
                  <div className="divide-y divide-[#E6E2DC]">
                    {so.items.map((item, i) => (
                      <div key={i} className="py-2 flex justify-between text-xs">
                        <span>{item.title} ({item.size} / {item.color}) × {item.quantity}</span>
                        <span className="font-mono tabular-nums">{formatBDT(item.lineTotal)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-[#E6E2DC] p-6">
            <h2 className="font-display text-2xl font-medium mb-4">Courier Tracking Log</h2>
            <div className="space-y-4">
              {order.timeline.map((ev, i) => (
                <div key={i} className="flex gap-3 text-xs border-b border-[#E6E2DC] pb-3 last:border-0 last:pb-0">
                  <CheckCircle2 className="w-4 h-4 text-[#8C7355] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-[#202020]">{ORDER_STATUS_LABELS[ev.status]} · {ev.location}</p>
                    <p className="text-[#5F5B56] mt-0.5">{ev.note}</p>
                    <p className="text-[#77736D] mt-0.5 font-mono">{formatDateTime(ev.timestamp)}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E6E2DC] p-6 space-y-3 text-sm">
            <h2 className="font-display text-2xl font-medium mb-2">Payment & Summary</h2>
            <div className="flex justify-between text-[#5F5B56]">
              <span>Method</span><span className="text-[#202020]">{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Simulated Online Payment'}</span>
            </div>
            <div className="flex justify-between text-[#5F5B56]">
              <span>Subtotal</span><span className="font-mono tabular-nums text-[#202020]">{formatBDT(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[#2F5E41]">
                <span>Discount</span><span className="font-mono tabular-nums">−{formatBDT(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5F5B56]">
              <span>Shipping</span><span className="font-mono tabular-nums text-[#202020]">{order.shippingCost === 0 ? 'Free' : formatBDT(order.shippingCost)}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E6E2DC] font-medium">
              <span>Total</span><span className="font-mono tabular-nums">{formatBDT(order.totalAmount)}</span>
            </div>
          </div>

          <div className="bg-white border border-[#E6E2DC] p-6 text-xs text-[#5F5B56] space-y-1.5">
            <h3 className="font-sans text-xs font-semibold text-[#202020] mb-2">Delivery Address</h3>
            <p className="text-[#202020] font-medium">{order.customerName}</p>
            <p>{order.customerPhone}</p>
            <p>{order.shippingAddress}</p>
            <p>{order.city} {order.postalCode}</p>
          </div>

          {order.status === 'order_placed' && (
            <button
              type="button"
              onClick={() => requestCustomerOrderAction(order.id, 'cancelled')}
              className="w-full py-2.5 border border-[#8C2D2D] text-[#8C2D2D] text-xs font-medium hover:bg-[#8C2D2D] hover:text-white transition-colors"
            >
              Cancel Order
            </button>
          )}
          {(order.status === 'shipped' || order.status === 'out_for_delivery') && (
            <button
              type="button"
              onClick={() => requestCustomerOrderAction(order.id, 'confirm_received')}
              className="w-full py-2.5 bg-[#2F5E41] text-white text-xs font-medium hover:opacity-90 transition-opacity"
            >
              Confirm Order Received
            </button>
          )}
          {order.status === 'delivered' && (
            <button
              type="button"
              onClick={() => requestCustomerOrderAction(order.id, 'return_requested')}
              className="w-full py-2.5 border border-[#202020] text-[#202020] text-xs font-medium hover:bg-[#F3F0EA]"
            >
              Request Return / Refund
            </button>
          )}
        </aside>
      </div>
    </div>
  );
};
