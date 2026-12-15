import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck, KeyRound, AlertCircle, ArrowLeft } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../../lib/firebase';
import { useApp } from '../../context/AppContext';
import { SeoHead } from '../../components/SeoHead';

interface AuthStatus {
  authenticated: boolean;
  adminEmail?: string;
  needsFirstRunClaim: boolean;
  envPasscodeConfigured: boolean;
}

export function AdminLoginPage() {
  const { data, adminToken, setAdminSession, showToast } = useApp();
  const navigate = useNavigate();

  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (adminToken) {
      navigate('/admin', { replace: true });
      return;
    }
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((j: AuthStatus) => setStatus(j))
      .catch(() =>
        setStatus({
          authenticated: false,
          needsFirstRunClaim: false,
          envPasscodeConfigured: false,
        })
      );
  }, [adminToken, navigate]);

  async function handleFirstRunClaim(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Administrator password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Unable to initialize administrator credentials.');
        return;
      }
      setAdminSession(json.token, json.adminEmail);
      showToast('Administrator access initialized and locked to your credentials.');
      navigate('/admin', { replace: true });
    } catch {
      setError('Network error while initializing administrator access.');
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!password) {
      setError('Enter your administrator passcode.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Invalid administrator credentials.');
        return;
      }
      setAdminSession(json.token, json.adminEmail);
      showToast('Signed in to Lakshmi Printers Admin Console.');
      navigate('/admin', { replace: true });
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleAdminSignIn() {
    setError('');
    setBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/admin/google-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'This Google account is not authorized for administrator access.');
        return;
      }
      setAdminSession(json.token, json.adminEmail);
      showToast(`Verified administrator session: ${json.adminEmail}`);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked by the browser popup.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col justify-center items-center px-4 py-12">
      <SeoHead
        title="Administrator Sign In | Lakshmi Printers"
        description="Restricted business management console for Lakshmi Printers."
      />
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-sm text-[#4B5565] hover:text-[#1A1A5E] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to website
          </button>
          <span className="text-xs font-mono text-[#6B7280] tracking-wider uppercase">
            Restricted Console
          </span>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-sm overflow-hidden">
          <div className="cmyk-rule" />
          <div className="p-8">
            <div className="flex items-center gap-3.5 mb-6">
              <img
                src={data.settings.logoUrl}
                alt="Lakshmi Printers"
                className="h-11 w-auto object-contain"
              />
              <div>
                <h1 className="text-xl font-bold text-[#0F172A] tracking-tight">
                  Administrator Console
                </h1>
                <p className="text-xs text-[#64748B]">
                  Single-owner access · {data.settings.businessName}
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {status?.needsFirstRunClaim ? (
              <form onSubmit={handleFirstRunClaim} className="space-y-4">
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#334155] leading-relaxed">
                  <div className="font-semibold text-[#0F172A] flex items-center gap-1.5 mb-1">
                    <KeyRound className="w-3.5 h-3.5 text-[#0B4A99]" />
                    First-Run Administrator Setup
                  </div>
                  Set your private administrator password once. This setup locks permanently after
                  initialization. You can also configure <code className="font-mono">ADMIN_PASSCODE</code> in
                  server secrets.
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    New Administrator Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#0B4A99]/20 focus:border-[#0B4A99]"
                    placeholder="Enter strong password"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Confirm Administrator Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#0B4A99]/20 focus:border-[#0B4A99]"
                    placeholder="Re-enter password"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-lg bg-[#D6231F] hover:bg-[#B81D1A] text-white text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  {busy ? 'Initializing...' : 'Initialize & Enter Admin Console'}
                </button>
              </form>
            ) : (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Administrator Passcode
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-3" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      className="w-full h-10 pl-10 pr-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#0B4A99]/20 focus:border-[#0B4A99]"
                      placeholder="Enter administrator passcode"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-lg bg-[#1A1A5E] hover:bg-[#0B4A99] text-white text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  {busy ? 'Verifying...' : 'Sign In to Admin Console'}
                </button>
              </form>
            )}

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E2E8F0]" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-[#64748B]">Or authorized owner Google ID</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleAdminSignIn}
              disabled={busy}
              className="w-full h-10 rounded-lg border border-[#CBD5E1] hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4 text-[#0B4A99]" />
              Sign In with Authorized Google Account
            </button>

            <p className="mt-5 text-[11px] text-[#64748B] text-center leading-relaxed">
              No public registration is permitted. Session tokens are verified server-side and held
              strictly in memory.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
