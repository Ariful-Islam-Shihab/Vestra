import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessageSquare, Send } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { formatBDT, formatDateTime, getEffectivePrice } from '../lib/format';
import { scopeConversationsForUser } from '../lib/session';

export const MessagesPage: React.FC<{ sellerMode?: boolean }> = ({ sellerMode = false }) => {
  const { conversations, messages, products, currentUser, activeShop, sendMessage, refreshConversations } = useVestra();
  const [params] = useSearchParams();
  const initialConv = params.get('c') || '';

  // Real-time polling every 2.5s so new messages appear without manual refresh
  useEffect(() => {
    if (!currentUser) return;
    refreshConversations();
    const timer = window.setInterval(() => {
      refreshConversations();
    }, 2500);
    return () => window.clearInterval(timer);
  }, [currentUser, refreshConversations]);

  const scopedConvs = useMemo(
    () => scopeConversationsForUser(conversations, currentUser, activeShop, sellerMode),
    [conversations, sellerMode, activeShop, currentUser]
  );

  const [selectedId, setSelectedId] = useState(initialConv || scopedConvs[0]?.id || '');
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (initialConv) setSelectedId(initialConv);
  }, [initialConv]);

  const activeConv = scopedConvs.find((c) => c.id === selectedId) ?? scopedConvs[0];
  const inquiredProduct = useMemo(
    () => (activeConv?.productId ? products.find((p) => p.id === activeConv.productId) : undefined),
    [activeConv?.productId, products]
  );
  const threadMessages = useMemo(
    () => (activeConv ? messages.filter((m) => m.conversationId === activeConv.id) : []),
    [messages, activeConv]
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim()) return;
    await sendMessage(activeConv.id, draft);
    setDraft('');
  };

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <MessageSquare className="w-9 h-9 text-[#8C7355] mx-auto stroke-[1.3]" />
        <h1 className="font-display text-4xl font-medium">Sign in to access messages</h1>
        <p className="text-sm text-[#5F5B56] leading-relaxed">
          Direct conversations with independent ateliers are private to your account.
        </p>
        <Link to="/login" className="inline-block px-6 py-3 bg-[#202020] text-white text-sm font-medium hover:bg-[#3A3835]">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className={sellerMode ? '' : 'max-w-[1280px] mx-auto px-4 md:px-8 py-12'}>
      <div className="mb-6">
        <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">
          {sellerMode ? 'Customer Inquiries' : 'Direct Atelier Chat'}
        </p>
        <h1 className="font-display text-4xl font-medium">Messages</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 bg-white border border-[#E6E2DC] min-h-[520px]">
        <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#E6E2DC] divide-y divide-[#E6E2DC]">
          {scopedConvs.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#77736D]">
              No conversations yet.
            </div>
          ) : (
            scopedConvs.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left p-4 transition-colors hover:bg-[#FAF9F6] ${
                  activeConv?.id === c.id ? 'bg-[#EFEAE1]' : ''
                }`}
              >
                <div className="flex justify-between items-baseline gap-2">
                  <p className="text-sm font-medium text-[#202020] truncate">
                    {sellerMode ? c.customerName : c.shopName}
                  </p>
                  <span className="text-[10px] font-mono text-[#77736D] shrink-0">
                    {formatDateTime(c.updatedAt)}
                  </span>
                </div>
                {c.productTitle && (
                  <p className="text-[11px] text-[#8C7355] truncate mt-0.5">{c.productTitle}</p>
                )}
                <p className="text-xs text-[#5F5B56] truncate mt-1">{c.lastMessage}</p>
              </button>
            ))
          )}
        </aside>

        <section className="md:col-span-8 flex flex-col">
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-[#77736D]">
              <MessageSquare className="w-8 h-8 mb-3 stroke-[1.3] text-[#8C7355]" />
              <p className="text-sm">Select a conversation or message an atelier from any product page.</p>
            </div>
          ) : (
            <>
              <div className="px-6 py-4 border-b border-[#E6E2DC] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm text-[#202020]">
                      {sellerMode ? activeConv.customerName : activeConv.shopName}
                    </p>
                    <span className="text-[10px] px-1.5 py-0.5 bg-[#EAF2EC] text-[#2F5E41] font-medium">
                      Live
                    </span>
                  </div>
                  {activeConv.productTitle && (
                    <p className="text-xs text-[#8C7355] mt-0.5">Inquiring about: {activeConv.productTitle}</p>
                  )}
                </div>
                {inquiredProduct && (
                  <Link
                    to={`/products/${inquiredProduct.id}`}
                    className="flex items-center gap-2.5 border border-[#E6E2DC] bg-[#FAF9F6] px-2.5 py-1.5 hover:border-[#8C7355] transition-colors"
                  >
                    <img
                      src={inquiredProduct.images[0]}
                      alt={inquiredProduct.title}
                      className="w-9 h-11 object-cover bg-[#F3F0EA] shrink-0"
                    />
                    <div className="min-w-0 max-w-[180px]">
                      <p className="text-[11px] font-medium text-[#202020] truncate">{inquiredProduct.title}</p>
                      <p className="text-[10px] font-mono text-[#8C7355]">{formatBDT(getEffectivePrice(inquiredProduct))} · View Product</p>
                    </div>
                  </Link>
                )}
              </div>

              <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[380px]">
                {threadMessages.map((msg) => {
                  const isMine = currentUser ? msg.senderId === currentUser.uid : msg.senderRole === 'customer';
                  return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] px-4 py-2.5 text-sm ${
                          isMine
                            ? 'bg-[#202020] text-[#FAF9F6]'
                            : 'bg-[#F3F0EA] text-[#202020] border border-[#E6E2DC]'
                        }`}
                      >
                        <p className="text-[11px] opacity-75 mb-1">{msg.senderName}</p>
                        <p className="leading-relaxed">{msg.body}</p>
                        <p className="text-[10px] opacity-60 font-mono mt-1">{formatDateTime(msg.createdAt)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSend} className="p-4 border-t border-[#E6E2DC] flex gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  aria-label="Message text"
                  className="flex-1 border border-[#E6E2DC] px-3 py-2 text-sm focus:outline-none focus:border-[#8C7355]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#202020] text-white text-sm inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> Send
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
