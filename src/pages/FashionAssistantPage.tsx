import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Send, Sparkles } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { formatBDT, getEffectivePrice } from '../lib/format';
import { SafeImage } from '../components/SafeImage';
import type { FashionStyle } from '../types/vestra';

interface AssistantTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  stylingNote?: string;
  source?: string;
  products?: { id: string; reason: string }[];
}

const SAMPLE_PROMPTS = [
  'Suggest a casual university outfit in neutral colors under ৳3,000',
  'Recommend something minimalist for a university presentation',
  'Find streetwear pieces that pair with black jeans',
  'Show heritage Jamdani outfits for a formal family dinner',
];

export const FashionAssistantPage: React.FC = () => {
  const { products, currentUser, currentPreferences, addToCart, savePreferences, showToast } = useVestra();
  const navigate = useNavigate();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [parsedSummary, setParsedSummary] = useState<string | null>(null);
  const [turns, setTurns] = useState<AssistantTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Describe an occasion, silhouette, color palette, or budget in natural language. Every recommendation is matched strictly against live, in-stock VESTRA marketplace inventory.',
      stylingNote: 'Tip: Include a budget in ৳ (for example, "under ৳3,500") to refine matches precisely.',
    },
  ]);

  const sendQuery = async (text: string) => {
    const prompt = text.trim();
    if (!prompt || loading) return;
    setInput('');
    setLoading(true);
    setTurns((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: prompt }]);

    try {
      const compactCatalog = products
        .filter((p) => p.status === 'active' && p.stock > 0)
        .map((p) => ({
          id: p.id,
          title: p.title,
          shopName: p.shopName,
          categorySlug: p.categorySlug,
          gender: p.gender,
          styles: p.styles,
          colors: p.colors,
          effectivePrice: getEffectivePrice(p),
          stock: p.stock,
        }));

      const res = await fetch('/api/ai/fashion-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          catalog: compactCatalog,
          preferences: currentPreferences,
        }),
      });
      const data = await res.json();
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'Here are available marketplace pieces matching your request.',
          stylingNote: data.stylingNote,
          source: data.source,
          products: Array.isArray(data.recommendations)
            ? data.recommendations.map((r: { productId: string; reason: string }) => ({
                id: r.productId,
                reason: r.reason,
              }))
            : [],
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'Unable to reach the styling assistant right now. You can continue browsing via marketplace filters.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const applyAsPreferences = async (text: string) => {
    if (!currentUser) {
      showToast('Please sign in to save style preferences.');
      navigate('/login');
      return;
    }
    try {
      const res = await fetch('/api/ai/parse-preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text }),
      });
      const data = await res.json();
      if (data?.criteria) {
        await savePreferences({
          categories: data.criteria.categories ?? [],
          styles: (data.criteria.styles ?? []) as FashionStyle[],
          colors: data.criteria.colors ?? [],
          minBudget: data.criteria.minBudget ?? 0,
          maxBudget: data.criteria.maxBudget ?? 10000,
          sizes: currentPreferences?.sizes ?? [],
          preferredShops: currentPreferences?.preferredShops ?? [],
          naturalLanguagePrompt: text,
          onboardingCompleted: true,
        });
        setParsedSummary(data.criteria.summary);
      }
    } catch {
      showToast('Could not parse preferences right now.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-12">
      <div className="border-b border-[#E6E2DC] pb-6 mb-8">
        <p className="text-xs tracking-[0.14em] text-[#8C7355] inline-flex items-center gap-1.5 mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          VESTRA Intelligence
        </p>
        <h1 className="font-display text-4xl md:text-5xl font-medium text-[#202020]">
          AI Fashion Assistant
        </h1>
        <p className="text-sm text-[#5F5B56] mt-2 max-w-2xl">
          Natural-language outfit planning grounded strictly on verified marketplace products, live prices, and available inventory.
        </p>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2 mb-8">
        {SAMPLE_PROMPTS.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => sendQuery(sample)}
            className="text-xs px-3.5 py-2 bg-white border border-[#E6E2DC] text-[#5F5B56] hover:border-[#8C7355] hover:text-[#202020] transition-colors text-left"
          >
            {sample}
          </button>
        ))}
      </div>

      {parsedSummary && (
        <div className="mb-6 bg-[#EFEAE1] border border-[#E6E2DC] px-4 py-3 text-xs text-[#202020]">
          Applied to your homepage recommendations: <strong>{parsedSummary}</strong>
        </div>
      )}

      {/* Conversation Thread */}
      <div className="space-y-8 mb-8">
        {turns.map((turn) => (
          <div key={turn.id} className={turn.role === 'user' ? 'flex justify-end' : ''}>
            {turn.role === 'user' ? (
              <div className="bg-[#202020] text-[#FAF9F6] px-5 py-3.5 max-w-xl text-sm leading-relaxed">
                <p>{turn.text}</p>
                <button
                  type="button"
                  onClick={() => applyAsPreferences(turn.text)}
                  className="text-[11px] text-[#E6D9C7] underline mt-2 hover:text-white"
                >
                  Apply as homepage style preferences
                </button>
              </div>
            ) : (
              <div className="bg-white border border-[#E6E2DC] p-6 space-y-5">
                <div className="space-y-2">
                  <p className="text-sm text-[#202020] leading-relaxed">{turn.text}</p>
                  {turn.stylingNote && (
                    <p className="text-xs text-[#77736D] italic">{turn.stylingNote}</p>
                  )}
                </div>

                {turn.products && turn.products.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[#E6E2DC]">
                    {turn.products.map(({ id, reason }) => {
                      const prod = products.find((p) => p.id === id);
                      if (!prod) return null;
                      return (
                        <div key={id} className="flex flex-col border border-[#E6E2DC] bg-[#FAF9F6]">
                          <Link to={`/products/${prod.id}`} className="aspect-[3/4] overflow-hidden bg-[#F3F0EA]">
                            <SafeImage src={prod.images[0]} alt={prod.title} toneClass={prod.imageTone} />
                          </Link>
                          <div className="p-3 flex flex-col flex-1 gap-1">
                            <span className="text-[11px] text-[#77736D]">{prod.shopName}</span>
                            <Link to={`/products/${prod.id}`} className="text-xs font-medium text-[#202020] line-clamp-1 hover:text-[#8C7355]">
                              {prod.title}
                            </Link>
                            <span className="font-mono text-xs tabular-nums text-[#202020]">
                              {formatBDT(getEffectivePrice(prod))}
                            </span>
                            <p className="text-[11px] text-[#8C7355] leading-snug mt-0.5 line-clamp-2">{reason}</p>
                            <button
                              type="button"
                              onClick={() => addToCart(prod, prod.sizes[0] ?? 'M', prod.colors[0] ?? 'Default', 1, true)}
                              className="mt-auto pt-2 text-[11px] font-medium text-[#202020] underline text-left hover:text-[#8C7355]"
                            >
                              Add to bag
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="bg-white border border-[#E6E2DC] p-5 inline-flex items-center gap-2.5 text-sm text-[#5F5B56]">
            <Loader2 className="w-4 h-4 animate-spin text-[#8C7355]" />
            Curating available pieces from live inventory...
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuery(input);
        }}
        className="flex gap-3 bg-white border border-[#E6E2DC] p-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for an outfit, occasion pairing, or budget recommendation..."
          aria-label="Ask AI Fashion Assistant"
          className="flex-1 px-3 py-2.5 text-sm bg-transparent focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-2.5 bg-[#202020] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#3A3835] disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          Ask
        </button>
      </form>
    </div>
  );
};
