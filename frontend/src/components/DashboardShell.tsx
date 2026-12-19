import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Menu, X } from 'lucide-react';
import { useVestra } from '../context/VestraContext';

export interface SidebarItem {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number;
}

interface DashboardShellProps {
  portalLabel: string;
  subtitle: string;
  items: SidebarItem[];
  storefrontUrl?: string;
  storefrontLabel?: string;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  portalLabel,
  subtitle,
  items,
  storefrontUrl = '/products',
  storefrontLabel = 'View Storefront',
  children,
}) => {
  const { currentUser, isDemoSession, logout, toast } = useVestra();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="p-6 border-b border-[#E6E2DC]">
        <Link
          to="/"
          className="font-display text-2xl font-semibold tracking-[0.14em] text-[#202020] block"
        >
          VESTRA
        </Link>
        <p className="text-xs text-[#77736D] mt-1">{portalLabel}</p>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label={portalLabel}>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to.endsWith('/dashboard')}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3 py-2.5 text-[13px] transition-colors ${
                  isActive
                    ? 'bg-[#EFEAE1] text-[#202020] font-medium'
                    : 'text-[#5F5B56] hover:bg-[#F3F0EA] hover:text-[#202020]'
                }`
              }
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="font-mono text-[11px] text-[#8C7355] tabular-nums">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#E6E2DC] space-y-3">
        <div className="text-xs">
          <p className="font-medium text-[#202020] truncate">
            {currentUser?.displayName || 'Guest'}
          </p>
          <p className="text-[#77736D] truncate">
            {isDemoSession ? 'Sandbox Preview' : currentUser?.email || ''}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#5F5B56] hover:text-[#202020]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Marketplace
          </Link>
          {currentUser && (
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 text-xs text-[#8C2D2D] hover:text-[#202020] text-left"
            >
              <LogOut className="w-3.5 h-3.5" />
              {isDemoSession ? 'Exit preview' : 'Sign out'}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#202020] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-[#E6E2DC] sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/40"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-white h-full border-r border-[#E6E2DC]">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 right-4 p-1 text-[#5F5B56]"
            >
              <X className="w-5 h-5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#E6E2DC] px-4 md:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open dashboard menu"
              className="lg:hidden p-1.5 text-[#202020]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#77736D] truncate">{portalLabel}</p>
              <p className="text-sm font-medium text-[#202020] truncate">{subtitle}</p>
            </div>
          </div>
          <Link
            to={storefrontUrl}
            className="px-3.5 py-2 border border-[#E6E2DC] bg-[#FAF9F6] text-xs font-medium text-[#202020] hover:border-[#8C7355] hover:text-[#8C7355] whitespace-nowrap shrink-0 transition-colors"
          >
            {storefrontLabel}
          </Link>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#202020] text-[#FAF9F6] px-5 py-3 text-sm shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
};
