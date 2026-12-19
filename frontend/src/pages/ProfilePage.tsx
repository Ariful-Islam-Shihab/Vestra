import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Sparkles, UserCheck } from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import type { FashionStyle } from '../types/vestra';

const ALL_CATEGORIES = ['womenswear', 'menswear', 'traditional', 'streetwear', 'accessories', 'footwear', 'kidswear'];
const ALL_STYLES: FashionStyle[] = ['minimalist', 'casual', 'streetwear', 'formal', 'smart-casual', 'traditional', 'vintage', 'luxury'];
const ALL_COLORS = ['Black', 'White', 'Beige', 'Gray', 'Blue', 'Brown', 'Pastels'];
const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

export const ProfilePage: React.FC = () => {
  const {
    authReady,
    currentUser,
    currentPreferences,
    savePreferences,
    updateCurrentProfile,
    logout,
    showToast,
  } = useVestra();

  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [cats, setCats] = useState<string[]>(currentPreferences?.categories ?? []);
  const [styles, setStyles] = useState<FashionStyle[]>(currentPreferences?.styles ?? []);
  const [colors, setColors] = useState<string[]>(currentPreferences?.colors ?? []);
  const [sizes, setSizes] = useState<string[]>(currentPreferences?.sizes ?? []);
  const [minBudget, setMinBudget] = useState(currentPreferences?.minBudget ?? 800);
  const [maxBudget, setMaxBudget] = useState(currentPreferences?.maxBudget ?? 6000);
  const [nlPrompt, setNlPrompt] = useState(currentPreferences?.naturalLanguagePrompt ?? '');
  const [parsing, setParsing] = useState(false);

  // Sync form state cleanly whenever the authenticated user or saved preferences change
  useEffect(() => {
    setDisplayName(currentUser?.displayName ?? '');
    setPhone(currentUser?.phone ?? '');
  }, [currentUser?.uid, currentUser?.displayName, currentUser?.phone]);

  useEffect(() => {
    setCats(currentPreferences?.categories ?? []);
    setStyles(currentPreferences?.styles ?? []);
    setColors(currentPreferences?.colors ?? []);
    setSizes(currentPreferences?.sizes ?? []);
    setMinBudget(currentPreferences?.minBudget ?? 800);
    setMaxBudget(currentPreferences?.maxBudget ?? 6000);
    setNlPrompt(currentPreferences?.naturalLanguagePrompt ?? '');
  }, [currentUser?.uid, currentPreferences]);

  const toggle = <T extends string>(arr: T[], val: T, set: (v: T[]) => void) => {
    set(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleInterpretPrompt = async () => {
    if (!nlPrompt.trim()) return;
    setParsing(true);
    try {
      const res = await fetch('/api/ai/parse-preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: nlPrompt }),
      });
      const data = await res.json();
      if (data?.criteria) {
        if (data.criteria.categories?.length) setCats(data.criteria.categories);
        if (data.criteria.styles?.length) setStyles(data.criteria.styles);
        if (data.criteria.colors?.length) setColors(data.criteria.colors);
        if (data.criteria.maxBudget) setMaxBudget(data.criteria.maxBudget);
        showToast(`Interpreted: ${data.criteria.summary}`);
      }
    } catch {
      showToast('Unable to parse prompt right now.');
    } finally {
      setParsing(false);
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await savePreferences({
        categories: cats,
        styles,
        colors,
        sizes,
        minBudget,
        maxBudget,
        preferredShops: currentPreferences?.preferredShops ?? [],
        naturalLanguagePrompt: nlPrompt,
        onboardingCompleted: true,
      });
    } catch {
      // Toast already surfaced by context
    }
  };

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <UserCheck className="w-9 h-9 text-[#8C7355] mx-auto stroke-[1.3]" />
        <h1 className="font-display text-4xl font-medium">
          {authReady ? 'Sign in to manage your profile' : 'Loading account...'}
        </h1>
        {authReady && (
          <>
            <p className="text-sm text-[#5F5B56] leading-relaxed">
              Your display name, saved addresses, order history, and personalized VESTRA Intelligence style preferences are private to your account.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to="/login" className="px-6 py-3 bg-[#202020] text-white text-sm font-medium hover:bg-[#3A3835]">
                Sign In
              </Link>
              <Link to="/register" className="px-6 py-3 border border-[#202020] text-[#202020] text-sm font-medium hover:bg-[#F3F0EA]">
                Create Account
              </Link>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-12 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E2DC] pb-6">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">Account & Onboarding</p>
          <h1 className="font-display text-4xl font-medium">{currentUser.displayName}</h1>
          <p className="text-xs text-[#5F5B56] mt-1">
            {currentUser.email} · Role: {currentUser.role}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E6E2DC] text-xs hover:border-[#202020]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </div>

      {/* Quick Profile Update */}
      {currentUser && (
        <section className="bg-white border border-[#E6E2DC] p-6 space-y-4">
          <h2 className="font-display text-2xl font-medium">Profile Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium mb-1">Display Name</label>
              <input id="prof-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="prof-phone" className="block text-xs font-medium mb-1">Phone Number</label>
              <input id="prof-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
            </div>
          </div>
          <button
            type="button"
            onClick={() => updateCurrentProfile({ displayName, phone })}
            className="px-5 py-2 bg-[#202020] text-white text-xs font-medium"
          >
            Save Profile
          </button>
        </section>
      )}

      {/* VESTRA Intelligence Style Onboarding */}
      <form onSubmit={handleSavePrefs} className="bg-white border border-[#E6E2DC] p-6 md:p-8 space-y-7">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#8C7355] inline-flex items-center gap-1.5 mb-1">
            <Sparkles className="w-3.5 h-3.5" /> VESTRA Intelligence Onboarding
          </p>
          <h2 className="font-display text-3xl font-medium">Personalize Your Wardrobe</h2>
          <p className="text-sm text-[#5F5B56] mt-1">
            Your selections directly weight our hybrid recommendation engine across the homepage and product discovery.
          </p>
        </div>

        {/* Natural-language Gemini Preference Parser */}
        <div className="bg-[#FAF9F6] border border-[#E6E2DC] p-4 space-y-2">
          <label htmlFor="nl-pref" className="block text-xs font-medium text-[#202020]">
            Describe what you are looking for (Natural Language)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="nl-pref"
              value={nlPrompt}
              onChange={(e) => setNlPrompt(e.target.value)}
              placeholder='e.g. "Casual university outfits, neutral colors, oversized shirts, budget ৳3,000"'
              className="flex-1 bg-white border border-[#E6E2DC] px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleInterpretPrompt}
              disabled={parsing}
              className="px-4 py-2 bg-[#8C7355] text-white text-xs font-medium hover:bg-[#745D42] whitespace-nowrap shrink-0"
            >
              {parsing ? 'Interpreting...' : 'Auto-fill with AI'}
            </button>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium mb-2.5">Preferred Categories</p>
          <div className="flex flex-wrap gap-2">
            {ALL_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggle(cats, c, setCats)}
                className={`px-3.5 py-1.5 text-xs capitalize border ${cats.includes(c) ? 'bg-[#202020] text-white border-[#202020]' : 'border-[#E6E2DC] text-[#5F5B56]'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium mb-2.5">Preferred Styles</p>
          <div className="flex flex-wrap gap-2">
            {ALL_STYLES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => toggle(styles, s, setStyles)}
                className={`px-3.5 py-1.5 text-xs capitalize border ${styles.includes(s) ? 'bg-[#202020] text-white border-[#202020]' : 'border-[#E6E2DC] text-[#5F5B56]'}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium mb-2.5">Preferred Color Palette</p>
          <div className="flex flex-wrap gap-2">
            {ALL_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggle(colors, c, setColors)}
                className={`px-3.5 py-1.5 text-xs border ${colors.includes(c) ? 'bg-[#202020] text-white border-[#202020]' : 'border-[#E6E2DC] text-[#5F5B56]'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="min-budget" className="block text-xs font-medium mb-1">
              Minimum Budget: <span className="font-mono">৳{minBudget.toLocaleString('en-US')}</span>
            </label>
            <input id="min-budget" type="number" min={0} step={100} value={minBudget} onChange={(e) => setMinBudget(Number(e.target.value))} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="max-budget" className="block text-xs font-medium mb-1">
              Maximum Budget: <span className="font-mono">৳{maxBudget.toLocaleString('en-US')}</span>
            </label>
            <input id="max-budget" type="number" min={500} step={250} value={maxBudget} onChange={(e) => setMaxBudget(Number(e.target.value))} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm font-mono" />
          </div>
        </div>

        <div>
          <p className="text-xs font-medium mb-2.5">Typical Sizes</p>
          <div className="flex flex-wrap gap-2">
            {ALL_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => toggle(sizes, s, setSizes)}
                className={`w-11 py-1.5 text-xs border ${sizes.includes(s) ? 'bg-[#202020] text-white border-[#202020]' : 'border-[#E6E2DC] text-[#5F5B56]'}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 flex items-center gap-4">
          <button
            type="submit"
            className="px-7 py-3 bg-[#202020] text-white text-sm font-medium hover:bg-[#3A3835]"
          >
            Save Preferences & Update Feed
          </button>
          <Link to="/" className="text-xs text-[#8C7355] hover:text-[#202020] underline">
            View personalized homepage
          </Link>
        </div>
      </form>
    </div>
  );
};
