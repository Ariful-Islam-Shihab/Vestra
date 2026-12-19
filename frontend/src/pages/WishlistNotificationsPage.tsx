import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, Heart } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { ProductCard } from '../components/ProductCard';
import { formatDateTime } from '../lib/format';
import { scopeNotificationsForUser } from '../lib/session';

export const WishlistPage: React.FC = () => {
  const { wishlist, products, currentUser } = useVestra();
  const saved = products.filter((p) => wishlist.includes(p.id));

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <Heart className="w-9 h-9 text-[#8C7355] mx-auto stroke-[1.3]" />
        <h1 className="font-display text-4xl font-medium">Sign in to save your wishlist</h1>
        <p className="text-sm text-[#5F5B56] leading-relaxed">
          Your saved pieces are tied to your account and directly refine VESTRA Intelligence recommendations.
        </p>
        <Link to="/login" className="inline-block px-6 py-3 bg-[#202020] text-white text-sm font-medium hover:bg-[#3A3835]">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1380px] mx-auto px-4 md:px-8 py-12">
      <div className="border-b border-[#E6E2DC] pb-6 mb-10">
        <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">Saved Curation</p>
        <h1 className="font-display text-4xl font-medium">Wishlist ({saved.length})</h1>
      </div>

      {saved.length === 0 ? (
        <div className="bg-white border border-[#E6E2DC] p-12 text-center">
          <p className="text-sm text-[#5F5B56] mb-5">Save pieces you love to personalize your VESTRA feed.</p>
          <Link to="/products" className="px-6 py-2.5 bg-[#202020] text-white text-sm">
            Explore Marketplace
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {saved.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const { notifications, currentUser, markNotificationRead, markAllNotificationsRead } = useVestra();
  const scoped = scopeNotificationsForUser(notifications, currentUser);

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <Bell className="w-9 h-9 text-[#8C7355] mx-auto stroke-[1.3]" />
        <h1 className="font-display text-4xl font-medium">Sign in to view notifications</h1>
        <p className="text-sm text-[#5F5B56] leading-relaxed">
          Order updates, seller replies, and review alerts appear here once you sign in.
        </p>
        <Link to="/login" className="inline-block px-6 py-3 bg-[#202020] text-white text-sm font-medium hover:bg-[#3A3835]">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-12">
      <div className="flex items-end justify-between border-b border-[#E6E2DC] pb-6 mb-8">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">Activity</p>
          <h1 className="font-display text-4xl font-medium">Notifications</h1>
        </div>
        {scoped.length > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 text-xs text-[#8C7355] hover:text-[#202020]"
          >
            <Check className="w-3.5 h-3.5" /> Mark all read
          </button>
        )}
      </div>

      {scoped.length === 0 ? (
        <div className="bg-white border border-[#E6E2DC] p-12 text-center">
          <Bell className="w-7 h-7 text-[#8C7355] mx-auto mb-3 stroke-[1.3]" />
          <p className="text-sm text-[#5F5B56]">No notifications yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#E6E2DC] bg-white border border-[#E6E2DC]">
          {scoped.map((n) => (
            <div key={n.id} className={`p-5 flex items-start justify-between gap-4 ${n.read ? 'opacity-70' : ''}`}>
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#202020]">{n.title}</p>
                <p className="text-xs text-[#5F5B56]">{n.body}</p>
                <p className="text-[11px] font-mono text-[#77736D]">{formatDateTime(n.createdAt)}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {n.link && (
                  <Link
                    to={n.link}
                    onClick={() => markNotificationRead(n.id)}
                    className="text-xs underline text-[#8C7355]"
                  >
                    Open
                  </Link>
                )}
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="text-xs text-[#5F5B56] hover:text-[#202020]"
                  >
                    Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
