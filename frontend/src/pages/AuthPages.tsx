import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, FileText, ShieldCheck, Store } from 'lucide-react';
import { useVestra, type DemoPersonaKey } from '../context/VestraContext';
import { APPLICATION_STATUS_LABELS, formatDate } from '../lib/format';
import { findVisibleSellerApplication, getAuthErrorMessage } from '../lib/session';

export const LoginPage: React.FC = () => {
  const { signInWithGoogle, signInEmail, resetPassword, switchDemoPersona } = useVestra();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await signInEmail(email, password);
      if (redirectTo && redirectTo.startsWith('/')) navigate(redirectTo);
      else if (user.role === 'admin') navigate('/admin/dashboard');
      else if (user.role === 'seller') navigate('/seller/dashboard');
      else navigate('/');
    } catch (err) {
      setError(getAuthErrorMessage(err, 'login'));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim()) {
      setError('Enter your email address above first.');
      return;
    }
    try {
      await resetPassword(email);
      setInfo('Password reset email requested.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset email.');
    }
  };

  const launchDemo = (persona: DemoPersonaKey, target: string) => {
    switchDemoPersona(persona);
    navigate(target);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-6 bg-white border border-[#E6E2DC] p-8 space-y-6">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">Welcome Back</p>
          <h1 className="font-display text-4xl font-medium">Sign in to VESTRA</h1>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full py-3 border border-[#202020] bg-white text-[#202020] text-sm font-medium hover:bg-[#F3F0EA] transition-colors"
        >
          Continue with Google
        </button>

        <div className="relative flex items-center text-xs text-[#77736D]">
          <div className="flex-1 border-t border-[#E6E2DC]" />
          <span className="px-3">or email</span>
          <div className="flex-1 border-t border-[#E6E2DC]" />
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium mb-1">Email</label>
            <input id="login-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label htmlFor="login-pw" className="block text-xs font-medium mb-1">Password</label>
            <input id="login-pw" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2.5 text-sm" />
          </div>
          {error && <p className="text-xs text-[#8C2D2D]">{error}</p>}
          {info && <p className="text-xs text-[#2F5E41]">{info}</p>}
          <button type="submit" disabled={loading} className="w-full py-3 bg-[#202020] text-white text-sm font-medium hover:bg-[#3A3835]">
            Sign In
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-[#5F5B56] pt-2 border-t border-[#E6E2DC]">
          <button type="button" onClick={handleReset} className="hover:text-[#202020]">
            Forgot password?
          </button>
          <div className="flex gap-4">
            <Link to={redirectTo ? `/register?redirect=${encodeURIComponent(redirectTo)}` : '/register'} className="underline text-[#202020]">Create account</Link>
            <Link to="/seller/register" className="underline text-[#8C7355]">Become a Seller</Link>
          </div>
        </div>
      </div>

      {/* Local Account Guide (NO Preview Sandbox — real backend authentication) */}
      <div className="lg:col-span-6 bg-[#F3F0EA] border border-[#E6E2DC] p-8 space-y-5">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#8C7355] mb-1">Real Local Authentication</p>
          <h2 className="font-display text-3xl font-medium">Sign In With Verified Accounts</h2>
          <p className="text-xs text-[#5F5B56] mt-1 leading-relaxed">
            Every account below authenticates against the local persistent database with hashed passwords and server-enforced session tokens. Suspended accounts are immediately blocked from signing in.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => { setEmail('ananya@vestra.example'); setPassword('Vestra123!'); }}
            className="w-full text-left bg-white border border-[#E6E2DC] p-4 hover:border-[#8C7355] transition-colors"
          >
            <p className="text-sm font-medium text-[#202020]">Customer A — Ananya (Minimalist / Luxury)</p>
            <p className="text-xs text-[#77736D] mt-0.5 font-mono">ananya@vestra.example · Vestra123!</p>
          </button>

          <button
            type="button"
            onClick={() => { setEmail('tanvir@vestra.example'); setPassword('Vestra123!'); }}
            className="w-full text-left bg-white border border-[#E6E2DC] p-4 hover:border-[#8C7355] transition-colors"
          >
            <p className="text-sm font-medium text-[#202020]">Customer B — Tanvir (Streetwear / Casual)</p>
            <p className="text-xs text-[#77736D] mt-0.5 font-mono">tanvir@vestra.example · Vestra123!</p>
          </button>

          <button
            type="button"
            onClick={() => { setEmail('soraia@vestra.example'); setPassword('Vestra123!'); }}
            className="w-full text-left bg-white border border-[#E6E2DC] p-4 hover:border-[#8C7355] transition-colors"
          >
            <p className="text-sm font-medium text-[#202020]">Shop Owner — Soraia Studio</p>
            <p className="text-xs text-[#77736D] mt-0.5 font-mono">soraia@vestra.example · Vestra123!</p>
          </button>

          <div className="bg-white border border-[#E6E2DC] p-4">
            <p className="text-sm font-medium text-[#202020] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#8C7355]" /> Administrator Provisioning
            </p>
            <p className="text-xs text-[#5F5B56] mt-1 leading-relaxed">
              Admin accounts cannot be created on the website. Run <code className="font-mono bg-[#F3F0EA] px-1">npm run create-admin</code> in your terminal to create or reset an admin account securely.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RegisterCustomerPage: React.FC = () => {
  const { registerCustomerEmail, signInWithGoogle } = useVestra();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await registerCustomerEmail(trimmedName, email.trim(), password);
      navigate(redirectTo && redirectTo.startsWith('/') ? redirectTo : '/profile');
    } catch (err) {
      setError(getAuthErrorMessage(err, 'register'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-14">
      <div className="bg-white border border-[#E6E2DC] p-8 space-y-6">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">Customer Registration</p>
          <h1 className="font-display text-4xl font-medium">Create your account</h1>
        </div>
        <button
          type="button"
          onClick={async () => {
            try {
              await signInWithGoogle();
              navigate('/profile');
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Google sign-in failed.');
            }
          }}
          className="w-full py-3 border border-[#202020] text-sm font-medium hover:bg-[#F3F0EA]"
        >
          Sign up with Google
        </button>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium mb-1">Full Name</label>
            <input id="reg-name" required value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium mb-1">Email Address</label>
            <input id="reg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label htmlFor="reg-pw" className="block text-xs font-medium mb-1">Password</label>
            <input id="reg-pw" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2.5 text-sm" />
          </div>
          {error && <p className="text-xs text-[#8C2D2D]">{error}</p>}
          <button type="submit" disabled={loading} className="w-full py-3 bg-[#202020] text-white text-sm font-medium">
            Register & Personalize Wardrobe
          </button>
        </form>

        <p className="text-xs text-[#5F5B56] pt-2 border-t border-[#E6E2DC]">
          Looking to open a shop?{' '}
          <Link to="/seller/register" className="underline text-[#8C7355] font-medium">
            Apply via Become a Seller
          </Link>
        </p>
      </div>
    </div>
  );
};

export const SellerRegisterPage: React.FC = () => {
  const { submitSellerApplication, currentUser, logout } = useVestra();
  const navigate = useNavigate();
  const [submittedAppId, setSubmittedAppId] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    shopName: '',
    shopCategory: 'Womenswear',
    shopDescription: '',
    businessAddress: '',
    businessContact: '',
    nidReference: '',
    tradeLicenseReference: '',
    authDocReference: '',
    storefrontNote: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.fullName || !form.email || !form.shopName || !form.nidReference) {
      setError('Please complete all required identity and shop fields.');
      return;
    }
    try {
      const shopSlug =
        form.shopName
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || `boutique-${Date.now()}`;
      const app = await submitSellerApplication({ ...form, shopSlug });
      setSubmittedAppId(app.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    }
  };

  if (currentUser && currentUser.role === 'customer' && !submittedAppId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <Store className="w-10 h-10 text-[#8C7355] mx-auto stroke-[1.4]" />
        <h1 className="font-display text-4xl font-medium">Seller Onboarding Requires a Business Account</h1>
        <p className="text-sm text-[#5F5B56] leading-relaxed">
          You are currently signed in as a customer (<strong className="text-[#202020]">{currentUser.email}</strong>). Regular customer accounts cannot apply to open a storefront. Sign out first to register a dedicated seller business account.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/seller/register');
            }}
            className="px-6 py-3 bg-[#202020] text-white text-sm font-medium hover:bg-[#3A3835]"
          >
            Sign Out & Apply as Seller
          </button>
          <Link to="/" className="px-6 py-3 border border-[#E6E2DC] text-sm">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (submittedAppId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <CheckCircle2 className="w-10 h-10 text-[#2F5E41] mx-auto stroke-[1.4]" />
        <h1 className="font-display text-4xl font-medium">Application Submitted</h1>
        <p className="text-sm text-[#5F5B56] leading-relaxed">
          Your seller application <span className="font-mono text-[#202020]">{submittedAppId}</span> is now <strong>Pending</strong> administrator verification. Seller publishing access activates upon approval.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link to="/seller/application-status" className="px-6 py-3 bg-[#202020] text-white text-sm">
            Track Application Status
          </Link>
          <Link to="/" className="px-6 py-3 border border-[#E6E2DC] text-sm">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-12">
      <div className="border-b border-[#E6E2DC] pb-6 mb-8">
        <p className="text-xs tracking-[0.14em] text-[#8C7355] inline-flex items-center gap-1.5 mb-1">
          <Store className="w-3.5 h-3.5" /> Dedicated Seller Onboarding
        </p>
        <h1 className="font-display text-4xl font-medium">Become a VESTRA Seller</h1>
        <p className="text-sm text-[#5F5B56] mt-2">
          Independent boutiques, ateliers, and clothing retailers submit verification documents here. Applications are reviewed by administrators before storefront activation.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-[#E6E2DC] p-6 md:p-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="s-name" className="block text-xs font-medium mb-1">Full Name *</label>
            <input id="s-name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="s-email" className="block text-xs font-medium mb-1">Email Address *</label>
            <input id="s-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="s-pw" className="block text-xs font-medium mb-1">Account Password</label>
            <input id="s-pw" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimum 6 characters" className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="s-phone" className="block text-xs font-medium mb-1">Phone Number *</label>
            <input id="s-phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="border-t border-[#E6E2DC] pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="s-shop" className="block text-xs font-medium mb-1">Shop Name *</label>
            <input id="s-shop" required value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="s-cat" className="block text-xs font-medium mb-1">Primary Category</label>
            <select id="s-cat" value={form.shopCategory} onChange={(e) => setForm({ ...form, shopCategory: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm bg-white">
              {['Womenswear', 'Menswear', 'Traditional & Heritage', 'Streetwear', 'Accessories', 'Footwear', 'Kidswear'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="s-desc" className="block text-xs font-medium mb-1">Shop Description *</label>
            <textarea id="s-desc" required rows={3} value={form.shopDescription} onChange={(e) => setForm({ ...form, shopDescription: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="s-addr" className="block text-xs font-medium mb-1">Business Address *</label>
            <input id="s-addr" required value={form.businessAddress} onChange={(e) => setForm({ ...form, businessAddress: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="border-t border-[#E6E2DC] pt-6 space-y-4">
          <h2 className="font-display text-2xl font-medium inline-flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#8C7355]" /> Verification Document References
          </h2>
          <p className="text-xs text-[#77736D]">
            Documents are stored securely for administrator verification only and are never publicly accessible.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="s-nid" className="block text-xs font-medium mb-1">NID / Identity Document Reference *</label>
              <input id="s-nid" required value={form.nidReference} onChange={(e) => setForm({ ...form, nidReference: e.target.value })} placeholder="e.g. NID-DOC-2026-XXXX" className="w-full border border-[#E6E2DC] px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label htmlFor="s-trade" className="block text-xs font-medium mb-1">Trade License Number</label>
              <input id="s-trade" value={form.tradeLicenseReference} onChange={(e) => setForm({ ...form, tradeLicenseReference: e.target.value })} placeholder="TRAD/DNCC/..." className="w-full border border-[#E6E2DC] px-3 py-2 text-sm font-mono" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="s-auth" className="block text-xs font-medium mb-1">Shop Ownership / Authorization Document</label>
              <input id="s-auth" value={form.authDocReference} onChange={(e) => setForm({ ...form, authDocReference: e.target.value })} placeholder="File reference or authorization certificate ID" className="w-full border border-[#E6E2DC] px-3 py-2 text-sm font-mono" />
            </div>
          </div>
        </div>

        {error && <p className="text-xs text-[#8C2D2D]">{error}</p>}

        <button type="submit" className="w-full py-3.5 bg-[#202020] text-white text-sm font-medium hover:bg-[#3A3835]">
          Submit Seller Application
        </button>
      </form>
    </div>
  );
};

export const SellerApplicationStatusPage: React.FC = () => {
  const { applications, currentUser, lastSubmittedAppId, resubmitSellerApplication } = useVestra();
  const app = findVisibleSellerApplication(applications, currentUser, lastSubmittedAppId);
  const [tradeRef, setTradeRef] = useState(app?.tradeLicenseReference ?? '');

  useEffect(() => {
    setTradeRef(app?.tradeLicenseReference ?? '');
  }, [app?.id, app?.tradeLicenseReference]);

  if (!app) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl">No application on file</h1>
        <p className="text-sm text-[#5F5B56]">
          {currentUser
            ? 'You have not submitted a seller application with this account yet.'
            : 'Sign in to check your seller application status, or submit a new application below.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {!currentUser && (
            <Link to="/login" className="px-6 py-2.5 border border-[#202020] text-[#202020] text-sm">
              Sign In
            </Link>
          )}
          <Link to="/seller/register" className="px-6 py-2.5 bg-[#202020] text-white text-sm">
            Apply to Sell
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-12 space-y-8">
      <div className="border-b border-[#E6E2DC] pb-6">
        <p className="text-xs tracking-[0.14em] text-[#77736D] mb-1">Application Tracking</p>
        <h1 className="font-display text-4xl font-medium">{app.shopName}</h1>
        <p className="text-sm text-[#8C7355] font-medium mt-1">
          Status: {APPLICATION_STATUS_LABELS[app.status]}
        </p>
      </div>

      {app.reviewNotes && (
        <div className="bg-[#EFEAE1] border border-[#E6E2DC] p-5 text-sm">
          <p className="font-medium text-[#202020] mb-1">Administrator Review Note</p>
          <p className="text-[#5F5B56]">{app.reviewNotes}</p>
        </div>
      )}

      {(app.status === 'requires_info' || app.status === 'rejected') && (
        <div className="bg-white border border-[#E6E2DC] p-6 space-y-4">
          <h2 className="font-display text-2xl font-medium">Update & Resubmit Application</h2>
          <div>
            <label htmlFor="resub-trade" className="block text-xs font-medium mb-1">Updated Trade License Reference</label>
            <input id="resub-trade" value={tradeRef} onChange={(e) => setTradeRef(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm font-mono" />
          </div>
          <button
            type="button"
            onClick={() => resubmitSellerApplication(app.id, { tradeLicenseReference: tradeRef })}
            className="px-6 py-2.5 bg-[#202020] text-white text-xs font-medium"
          >
            Resubmit for Review
          </button>
        </div>
      )}

      <div className="bg-white border border-[#E6E2DC] p-6 space-y-4">
        <h2 className="font-display text-2xl font-medium">Verification Timeline</h2>
        <div className="space-y-3">
          {app.history.map((h, i) => (
            <div key={i} className="text-xs border-b border-[#E6E2DC] pb-3 last:border-0 last:pb-0">
              <p className="font-medium text-[#202020]">{APPLICATION_STATUS_LABELS[h.status]} · {h.actor}</p>
              <p className="text-[#5F5B56] mt-0.5">{h.note}</p>
              <p className="font-mono text-[#77736D] mt-0.5">{formatDate(h.at)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
