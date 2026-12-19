import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Heart,
  Menu,
  MessageSquare,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { GeminiChatWidget } from './GeminiChatWidget';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { cart, wishlist, notifications, currentUser, isDemoSession, logout, toast } = useVestra();
  const [bannerOpen, setBannerOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const unreadNotifs = currentUser
    ? notifications.filter((n) => n.userId === currentUser.uid && !n.read).length
    : 0;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#202020]">
      {bannerOpen && (
        <div className="bg-[#202020] text-[#FAF9F6] h-8 px-3 sm:px-4 flex items-center justify-between gap-2 text-[11px] sm:text-[12px] tracking-wide">
          <div className="hidden sm:block w-5" aria-hidden="true" />
          <p className="text-center flex-1 whitespace-nowrap">
            <span className="hidden sm:inline">Complimentary shipping over ৳5,000 · </span>
            Use code <span className="font-mono text-[#E3D5C1]">VESTRA10</span> for 10% off
          </p>
          <button
            type="button"
            onClick={() => setBannerOpen(false)}
            aria-label="Dismiss announcement"
            className="text-[#FAF9F6]/70 hover:text-white transition-colors shrink-0 p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Clean single-row 3-zone header */}
      <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E6E2DC]">
        <div className="max-w-[1380px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 text-[#202020] hover:text-[#8C7355]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link
              to="/"
              className="font-display text-[26px] font-semibold tracking-[0.14em] text-[#202020] whitespace-nowrap shrink-0"
            >
              VESTRA
            </Link>
          </div>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[#5F5B56]"
          >
            <NavLink
              to="/products"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#202020] ${
                  isActive ? 'text-[#202020] border-b border-[#202020]' : ''
                }`
              }
            >
              Marketplace
            </NavLink>
            <NavLink
              to="/categories/womenswear"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#202020] ${
                  isActive ? 'text-[#202020] border-b border-[#202020]' : ''
                }`
              }
            >
              Women
            </NavLink>
            <NavLink
              to="/categories/menswear"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#202020] ${
                  isActive ? 'text-[#202020] border-b border-[#202020]' : ''
                }`
              }
            >
              Men
            </NavLink>
            <NavLink
              to="/categories/traditional"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#202020] ${
                  isActive ? 'text-[#202020] border-b border-[#202020]' : ''
                }`
              }
            >
              Heritage
            </NavLink>
            <NavLink
              to="/shops"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#202020] ${
                  isActive ? 'text-[#202020] border-b border-[#202020]' : ''
                }`
              }
            >
              Shops
            </NavLink>
            <NavLink
              to="/fashion-assistant"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 pb-0.5 transition-colors hover:text-[#8C7355] ${
                  isActive ? 'text-[#8C7355] border-b border-[#8C7355]' : ''
                }`
              }
            >
              <Sparkles className="w-3.5 h-3.5" />
              Stylist
            </NavLink>
          </nav>

          {/* Zone 3: Utility icons & Account / Bag */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search marketplace"
              className="p-2 text-[#202020] hover:text-[#8C7355] transition-colors"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${currentUser ? wishlist.length : 0} items)`}
              className="hidden sm:inline-flex relative p-2 text-[#202020] hover:text-[#8C7355] transition-colors"
            >
              <Heart className="w-[18px] h-[18px]" />
              {currentUser && wishlist.length > 0 && (
                <span className="absolute top-1 right-1 text-[10px] font-mono leading-none bg-[#8C7355] text-white px-1 py-0.5 rounded-full tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </Link>

            {currentUser && (
              <>
                <Link
                  to="/messages"
                  aria-label="Chat history & messages"
                  title="Chat History"
                  className="hidden sm:inline-flex relative p-2 text-[#202020] hover:text-[#8C7355] transition-colors"
                >
                  <MessageSquare className="w-[18px] h-[18px]" />
                </Link>
                <Link
                  to="/orders"
                  aria-label="Track orders & buying history"
                  title="Orders & Tracking"
                  className="hidden sm:inline-flex relative p-2 text-[#202020] hover:text-[#8C7355] transition-colors"
                >
                  <Package className="w-[18px] h-[18px]" />
                </Link>
                <Link
                  to="/notifications"
                  aria-label="Notifications"
                  className="hidden md:inline-flex relative p-2 text-[#202020] hover:text-[#8C7355] transition-colors"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadNotifs > 0 && (
                    <span className="absolute top-1 right-1 text-[10px] font-mono leading-none bg-[#202020] text-white px-1 py-0.5 rounded-full tabular-nums">
                      {unreadNotifs}
                    </span>
                  )}
                </Link>
              </>
            )}

            <Link
              to={
                currentUser?.role === 'admin'
                  ? '/admin/dashboard'
                  : currentUser?.role === 'seller'
                  ? '/seller/dashboard'
                  : currentUser
                  ? '/profile'
                  : '/login'
              }
              aria-label={currentUser ? 'Account dashboard' : 'Sign in'}
              className="p-2 text-[#202020] hover:text-[#8C7355] transition-colors"
            >
              <User className="w-[18px] h-[18px]" />
            </Link>

            <Link
              to="/cart"
              aria-label={`Shopping bag (${cartCount} items)`}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium bg-[#202020] text-white hover:bg-[#3A3835] transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{cartCount}</span>
            </Link>
          </div>
        </div>

        {/* Inline search reveal */}
        {searchOpen && (
          <div className="border-t border-[#E6E2DC] bg-white px-4 md:px-8 py-3">
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex items-center gap-3">
              <Search className="w-4 h-4 text-[#77736D] shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search oversized shirts, Jamdani, linen blazers, or ateliers..."
                aria-label="Search products"
                className="flex-1 bg-transparent text-sm text-[#202020] placeholder:text-[#77736D] focus:outline-none py-1.5"
              />
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium bg-[#202020] text-white hover:bg-[#3A3835] whitespace-nowrap shrink-0"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1 text-[#77736D] hover:text-[#202020]"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Active Sandbox Preview Notice (subtle hairline strip only when testing demo persona) */}
      {isDemoSession && currentUser && (
        <div className="bg-[#EFEAE1] border-b border-[#E6E2DC] px-4 py-1.5 text-xs text-[#5F5B56] flex items-center justify-center gap-3 flex-wrap">
          <span>
            Viewing sandbox preview as <strong className="text-[#202020]">{currentUser.displayName}</strong> ({currentUser.role})
          </span>
          <Link to="/login" className="underline text-[#8C7355] hover:text-[#202020]">
            Switch account
          </Link>
          <button type="button" onClick={() => logout()} className="underline hover:text-[#202020]">
            Exit preview
          </button>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/40"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#FAF9F6] h-full border-r border-[#E6E2DC] p-6 flex flex-col">
            <div className="flex items-center justify-between mb-8">
              <span className="font-display text-2xl font-semibold tracking-[0.14em]">VESTRA</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex flex-col gap-4 text-[15px]">
              {[
                ['/', 'Home'],
                ['/products', 'Marketplace'],
                ['/categories/womenswear', 'Womenswear'],
                ['/categories/menswear', 'Menswear'],
                ['/categories/traditional', 'Traditional & Heritage'],
                ['/categories/streetwear', 'Streetwear'],
                ['/categories/accessories', 'Accessories'],
                ['/fashion-assistant', 'AI Fashion Assistant'],
                ...(currentUser
                  ? [
                      ['/wishlist', 'Wishlist'],
                      ['/orders', 'Orders & Tracking'],
                      ['/messages', 'Messages'],
                      ['/profile', 'Profile & Preferences'],
                    ]
                  : [['/login', 'Sign In / Create Account']]),
                ...(!currentUser ? [['/seller/register', 'Become a Seller']] : []),
                ...(currentUser?.role === 'seller' || currentUser?.role === 'admin'
                  ? [['/seller/dashboard', 'Seller Portal']]
                  : []),
                ...(currentUser?.role === 'admin'
                  ? [['/admin/dashboard', 'Admin Control Panel']]
                  : []),
              ].map(([to, label]) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-[#202020] hover:text-[#8C7355] py-0.5"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      )}

      <main className="flex-1">{children}</main>

      <GeminiChatWidget />

      {/* Footer */}
      <footer className="bg-white border-t border-[#E6E2DC] mt-20">
        <div className="max-w-[1380px] mx-auto px-4 md:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <Link to="/" className="font-display text-2xl font-semibold tracking-[0.14em] text-[#202020]">
              VESTRA
            </Link>
            <p className="text-sm text-[#5F5B56] mt-3 leading-relaxed max-w-xs">
              A minimal luxury multi-vendor fashion marketplace bringing independent Dhaka ateliers and adaptive styling together.
            </p>
          </div>
          <div>
            <h3 className="font-sans text-xs font-semibold tracking-wider text-[#202020] mb-4">
              Marketplace
            </h3>
            <ul className="space-y-2.5 text-sm text-[#5F5B56]">
              <li><Link to="/products" className="hover:text-[#202020]">All Collections</Link></li>
              <li><Link to="/categories/womenswear" className="hover:text-[#202020]">Womenswear</Link></li>
              <li><Link to="/categories/menswear" className="hover:text-[#202020]">Menswear</Link></li>
              <li><Link to="/categories/traditional" className="hover:text-[#202020]">Traditional & Heritage</Link></li>
              <li><Link to="/fashion-assistant" className="hover:text-[#202020]">AI Fashion Assistant</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-sans text-xs font-semibold tracking-wider text-[#202020] mb-4">
              For Sellers & Partners
            </h3>
            <ul className="space-y-2.5 text-sm text-[#5F5B56]">
              {!currentUser && (
                <li><Link to="/seller/register" className="hover:text-[#202020]">Become a Seller</Link></li>
              )}
              <li><Link to="/seller/application-status" className="hover:text-[#202020]">Application Status</Link></li>
              <li><Link to="/seller/dashboard" className="hover:text-[#202020]">Seller Dashboard</Link></li>
              <li><Link to="/admin/dashboard" className="hover:text-[#202020]">Admin Portal</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-sans text-xs font-semibold tracking-wider text-[#202020] mb-4">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm text-[#5F5B56]">
              <li><Link to="/orders" className="hover:text-[#202020]">Order Tracking</Link></li>
              <li><Link to="/profile" className="hover:text-[#202020]">Style Preferences</Link></li>
              <li><Link to="/messages" className="hover:text-[#202020] inline-flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5" /> Messages</Link></li>
              <li><Link to="/login" className="hover:text-[#202020]">Sign In / Accounts</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#E6E2DC] px-4 md:px-8 py-5 text-xs text-[#77736D] max-w-[1380px] mx-auto flex flex-col sm:flex-row justify-between gap-2">
          <span>© 2026 VESTRA Marketplace. University Prompt Engineering Project.</span>
          <span>Payments & courier updates are simulated for demonstration.</span>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#202020] text-[#FAF9F6] px-5 py-3 text-sm shadow-lg border border-[#3A3835] max-w-sm"
        >
          {toast}
        </div>
      )}
    </div>
  );
};
