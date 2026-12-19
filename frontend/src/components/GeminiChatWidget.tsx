import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Send, Sparkles, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatBDT } from '../lib/format';
import { useVestra } from '../context/VestraContext';
import { SafeImage } from './SafeImage';

interface ChatRec {
  productId: string;
  title: string;
  shopName: string;
  shopSlug: string;
  price: number;
  image: string;
  reason: string;
}

interface WidgetMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: string;
  recommendations?: ChatRec[];
}

const QUICK_PROMPTS = [
  'Sweaters under 5000 taka',
  'Minimalist linen blazer',
  'Streetwear hoodies under 3500',
];

export const GeminiChatWidget: React.FC = () => {
  const { currentPreferences } = useVestra();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<WidgetMessage[]>([
    {
      id: 'init',
      role: 'assistant',
      text: 'Ask me to find anything in VESTRA — try "Sweaters under 5000 taka" or "Heritage panjabi for a wedding".',
    },
  ]);

  const send = async (promptText: string) => {
    const text = promptText.trim();
    if (!text || loading) return;
    setInput('');
    setLoading(true);
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text }]);
    try {
      const data = await apiFetch<{
        reply: string;
        source?: string;
        recommendations?: ChatRec[];
      }>('/api/ai/fashion-assistant', {
        method: 'POST',
        body: JSON.stringify({ message: text, preferences: currentPreferences }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          source: data.source,
          recommendations: data.recommendations ?? [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Could not reach the styling assistant right now.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Gemini Fashion Assistant"
          className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-4 py-3 bg-[#202020] text-[#FAF9F6] text-xs font-medium shadow-lg border border-[#3A3835] hover:bg-[#8C7355] transition-colors"
        >
          <Sparkles className="w-4 h-4 text-[#E6D9C7]" />
          <span>Ask Gemini Stylist</span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="VESTRA Gemini Fashion Assistant"
          className="fixed bottom-5 left-5 z-50 w-[360px] max-w-[calc(100vw-2.5rem)] h-[520px] max-h-[calc(100vh-5rem)] bg-[#FAF9F6] border border-[#202020] shadow-2xl flex flex-col"
        >
          <div className="bg-[#202020] text-[#FAF9F6] px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#E6D9C7]" />
                VESTRA Gemini Stylist
              </p>
              <p className="text-[10px] text-[#CFC9BE]">Live catalog search & outfit advice</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="p-1 text-[#CFC9BE] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : ''}>
                <div
                  className={
                    m.role === 'user'
                      ? 'bg-[#202020] text-white text-xs px-3 py-2 max-w-[85%]'
                      : 'bg-white border border-[#E6E2DC] text-[#202020] text-xs p-3 space-y-2'
                  }
                >
                  <p className="leading-relaxed">{m.text}</p>
                  {m.recommendations && m.recommendations.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-[#E6E2DC]">
                      {m.recommendations.slice(0, 4).map((r) => (
                        <Link
                          key={r.productId}
                          to={`/products/${r.productId}`}
                          onClick={() => setOpen(false)}
                          className="flex gap-2.5 p-1.5 hover:bg-[#FAF9F6] border border-transparent hover:border-[#E6E2DC] transition-colors"
                        >
                          <div className="w-12 h-14 bg-[#F3F0EA] shrink-0 overflow-hidden">
                            <SafeImage src={r.image} alt={r.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-[11px] text-[#202020] truncate">{r.title}</p>
                            <p className="text-[10px] text-[#77736D] truncate">{r.shopName}</p>
                            <p className="font-mono text-[11px] text-[#8C7355] mt-0.5">{formatBDT(r.price)}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="inline-flex items-center gap-2 text-xs text-[#77736D] bg-white border border-[#E6E2DC] px-3 py-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8C7355]" />
                Searching catalog...
              </div>
            )}
          </div>

          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => send(qp)}
                className="text-[10px] px-2 py-1 bg-white border border-[#E6E2DC] text-[#5F5B56] hover:border-[#8C7355] hover:text-[#202020]"
              >
                {qp}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-[#E6E2DC] bg-white p-2 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Sweaters under 5000 taka..."
              className="flex-1 text-xs px-2.5 py-2 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="p-2 bg-[#202020] text-white hover:bg-[#3A3835] disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
