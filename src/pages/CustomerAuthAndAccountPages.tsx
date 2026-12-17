import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FileDown, LogOut, CheckCircle2, Shield } from 'lucide-react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
} from '../lib/firebase';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { formatINR, INDIAN_STATES } from '../lib/gst';
import type {
  AppointmentRecord,
  CustomerProfile,
  EnquiryRecord,
  InvoiceRecord,
  OrderRecord,
  PaymentRecord,
  QuotationRecord,
} from '../types/domain';

export function CustomerLoginPage() {
  const { showToast } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get('redirect') || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      showToast('Signed in successfully.');
      navigate(redirect);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed')) {
        setError('Email/Password sign-in must be enabled in Firebase Console → Authentication → Sign-in method. You can use Google Sign-In below right away.');
      } else if (
        msg.includes('invalid-credential') ||
        msg.includes('user-not-found') ||
        msg.includes('wrong-password') ||
        msg.includes('invalid-email')
      ) {
        setError('Invalid email or password.');
      } else {
        setError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      await fetch('/api/customer/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          uid: cred.user.uid,
          fullName: cred.user.displayName || 'Customer',
          email: cred.user.email || '',
          mobile: '',
        }),
      }).catch(() => {});
      showToast('Signed in with Google.');
      navigate(redirect);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email) {
      setError('Enter your email address above first to receive a password reset link.');
      return;
    }
    setError('');
    try {
      await sendPasswordResetEmail(auth, email);
      setResetSent(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('user-not-found') || msg.includes('invalid-email')) {
        setResetSent(true);
      } else {
        setError('Could not send password reset email right now.');
      }
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <SeoHead title="Customer Login | Lakshmi Printers" description="Sign in to your Lakshmi Printers customer account to view orders, downloads, and GST invoices." />
      <Breadcrumbs items={[{ label: 'Customer Login' }]} />
      <div className="border border-slate-200 rounded-lg p-7 bg-white">
        <h1 className="text-2xl font-extrabold text-slate-950 font-display">Customer Login</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Access your orders, purchased digital templates, GST tax invoices, and printing quotations.
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleLogin}
          className="mt-6 w-full py-2.5 px-4 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
        >
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="flex-1 h-px bg-slate-200" />
          <span>or sign in with email</span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700">Email Address</label>
            <input id="login-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
          </div>
          <div>
            <label htmlFor="login-pass" className="block text-xs font-semibold text-slate-700">Password</label>
            <input id="login-pass" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
          </div>
          {error && <p className="text-xs text-[#D6231F]">{error}</p>}
          {resetSent && <p className="text-xs text-emerald-700">Password reset email sent to {email}.</p>}
          <button type="submit" disabled={busy} className="w-full py-2.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18] disabled:opacity-60">
            {busy ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
          <button type="button" onClick={handlePasswordReset} className="text-[#0B4A99] hover:underline">
            Forgot password?
          </button>
          <Link to={`/register?redirect=${encodeURIComponent(redirect)}`} className="font-semibold text-[#0B4A99] hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}

export function CustomerRegisterPage() {
  const { showToast } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get('redirect') || '/account';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: fullName });
      await sendEmailVerification(cred.user).catch(() => {});
      const idToken = await cred.user.getIdToken();
      await fetch('/api/customer/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ uid: cred.user.uid, fullName, email, mobile }),
      });
      showToast('Account created! Please verify your email address.');
      navigate(redirect);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      if (msg.includes('operation-not-allowed')) {
        setError('Enable Email/Password sign-in in Firebase Console → Authentication → Sign-in method, or sign up immediately with Google below.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleRegister = async () => {
    setError('');
    setBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      await fetch('/api/customer/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          uid: cred.user.uid,
          fullName: cred.user.displayName || 'Customer',
          email: cred.user.email || '',
          mobile: '',
        }),
      });
      showToast('Account ready!');
      navigate(redirect);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-up failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <SeoHead title="Register Customer Account | Lakshmi Printers" description="Create a Lakshmi Printers customer account for digital downloads, invoices, and quote tracking." />
      <Breadcrumbs items={[{ label: 'Register' }]} />
      <div className="border border-slate-200 rounded-lg p-7 bg-white">
        <h1 className="text-2xl font-extrabold text-slate-950 font-display">Create Customer Account</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Required only for digital purchases and saving your order, quotation, and invoice history.
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleRegister}
          className="mt-5 w-full py-2.5 px-4 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
        >
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="flex-1 h-px bg-slate-200" />
          <span>or register with email</span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700">Full Name *</label>
            <input id="reg-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700">Email Address *</label>
            <input id="reg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
          </div>
          <div>
            <label htmlFor="reg-mobile" className="block text-xs font-semibold text-slate-700">Mobile Number *</label>
            <input id="reg-mobile" required value={mobile} onChange={(e) => setMobile(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
          </div>
          <div>
            <label htmlFor="reg-pass" className="block text-xs font-semibold text-slate-700">Password (min 6 chars) *</label>
            <input id="reg-pass" type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
          </div>
          {error && <p className="text-xs text-[#D6231F]">{error}</p>}
          <button type="submit" disabled={busy} className="w-full py-2.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18] disabled:opacity-60">
            {busy ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-4 text-xs text-slate-600 text-center">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#0B4A99] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

type AccountTab = 'overview' | 'profile' | 'orders' | 'downloads' | 'invoices' | 'quotations' | 'appointments';

export function CustomerAccountPage() {
  const { user, authReady, logoutCustomer, showToast } = useApp();
  const [tab, setTab] = useState<AccountTab>('overview');
  const [dashboard, setDashboard] = useState<{
    profile?: CustomerProfile;
    orders: OrderRecord[];
    payments: PaymentRecord[];
    invoices: InvoiceRecord[];
    enquiries: EnquiryRecord[];
    quotations: QuotationRecord[];
    appointments: AppointmentRecord[];
  }>({
    orders: [],
    payments: [],
    invoices: [],
    enquiries: [],
    quotations: [],
    appointments: [],
  });
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    mobile: '',
    company: '',
    gstin: '',
    address: '',
    city: '',
    state: 'Telangana',
    pinCode: '',
    whatsappOptIn: false,
    emailOptIn: true,
  });

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [privacyBusy, setPrivacyBusy] = useState(false);

  const getCustomerHeaders = useCallback(async (extra: Record<string, string> = {}) => {
    const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
    return idToken ? { ...extra, Authorization: `Bearer ${idToken}` } : { ...extra };
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!user?.uid) return;
    const headers = await getCustomerHeaders();
    const res = await fetch(
      `/api/customer/dashboard?customerId=${encodeURIComponent(user.uid)}&email=${encodeURIComponent(user.email || '')}`,
      { headers }
    );
    if (res.ok) {
      const json = await res.json();
      setDashboard(json);
      if (json.profile) {
        setProfileForm({
          fullName: json.profile.fullName || user.displayName || '',
          mobile: json.profile.mobile || '',
          company: json.profile.company || '',
          gstin: json.profile.gstin || '',
          address: json.profile.address || '',
          city: json.profile.city || '',
          state: json.profile.state || 'Telangana',
          pinCode: json.profile.pinCode || '',
          whatsappOptIn: Boolean(json.profile.whatsappOptIn),
          emailOptIn: json.profile.emailOptIn ?? true,
        });
      } else {
        setProfileForm((p) => ({ ...p, fullName: user.displayName || '' }));
      }
    }
  }, [user?.uid, user?.email, user?.displayName, getCustomerHeaders]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (!authReady) {
    return <div className="max-w-5xl mx-auto px-4 py-16 text-sm text-slate-500">Loading account...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <Shield className="w-10 h-10 text-[#0B4A99] mx-auto" />
        <h1 className="mt-4 text-2xl font-bold font-display">Sign in to view your Customer Dashboard</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your orders, purchased digital templates, GST tax invoices, quotations, and appointments are private to your account.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/login" className="px-5 py-2.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md">
            Customer Login
          </Link>
          <Link to="/register" className="px-5 py-2.5 text-sm font-semibold text-[#0B4A99] border border-[#0B4A99] rounded-md">
            Register
          </Link>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const stateObj = INDIAN_STATES.find((s) => s.name === profileForm.state);
    const headers = await getCustomerHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/customer/profile', {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        uid: user.uid,
        email: user.email,
        ...profileForm,
        stateCode: stateObj?.code || '36',
        country: 'India',
      }),
    });
    if (res.ok) {
      showToast('Profile and preferences saved.');
      loadDashboard();
    } else {
      showToast('Unable to save profile changes.');
    }
  };

  const handleSignedDownload = async (
    resourceType: 'invoice' | 'paid_product' | 'quotation',
    resourceId: string,
    orderId?: string
  ) => {
    const headers = await getCustomerHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/files/sign-download', {
      method: 'POST',
      headers,
      body: JSON.stringify({ resourceType, resourceId, orderId, customerId: user.uid }),
    });
    const json = await res.json();
    if (res.ok && json.url) {
      const a = document.createElement('a');
      a.href = json.url;
      a.download = '';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      showToast(json.error || 'Could not authorize download.');
    }
  };

  const handleQuoteDecision = async (quoteId: string, decision: 'Accepted' | 'Rejected') => {
    const headers = await getCustomerHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`/api/customer/quotations/${quoteId}/respond`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ customerId: user.uid, decision }),
    });
    if (res.ok) {
      showToast(`Quotation marked as ${decision}.`);
      loadDashboard();
    }
  };

  const handleExportMyData = async () => {
    setPrivacyBusy(true);
    try {
      const headers = await getCustomerHeaders();
      const res = await fetch('/api/customer/export', { headers });
      if (!res.ok) {
        showToast('Could not export your account data.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lakshmi-printers-my-data.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Personal data export downloaded.');
    } finally {
      setPrivacyBusy(false);
    }
  };

  const handleDeleteAccountData = async () => {
    setPrivacyBusy(true);
    try {
      const headers = await getCustomerHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/customer/delete', { method: 'POST', headers });
      if (res.ok) {
        showToast('Your CRM profile and marketing consents have been deleted.');
        await logoutCustomer();
      } else {
        showToast('Unable to process data deletion request.');
      }
    } finally {
      setPrivacyBusy(false);
      setConfirmDeleteOpen(false);
    }
  };

  const paidOrders = dashboard.orders.filter((o) => ['paid', 'completed'].includes(o.status));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead title="Customer Account Dashboard | Lakshmi Printers" description="Manage your Lakshmi Printers orders, digital downloads, tax invoices, quotations, and profile." />
      <Breadcrumbs items={[{ label: 'My Account' }]} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 font-display">
            Welcome, {profileForm.fullName || user.displayName || user.email}
          </h1>
          <div className="mt-1 text-xs text-slate-500 flex items-center gap-2">
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            <span>{user.emailVerified ? 'Verified Account' : 'Email Verification Pending'}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={logoutCustomer}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 w-fit"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        {(
          [
            ['overview', 'Overview'],
            ['orders', `Orders (${dashboard.orders.length})`],
            ['downloads', 'Purchased Downloads'],
            ['invoices', `Invoices (${dashboard.invoices.length})`],
            ['quotations', `Quotations (${dashboard.quotations.length})`],
            ['appointments', `Appointments (${dashboard.appointments.length})`],
            ['profile', 'Profile & Security'],
          ] as Array<[AccountTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors ${
              tab === key ? 'bg-[#0B4A99] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === 'overview' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Total Orders</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-950">{dashboard.orders.length}</div>
            </div>
            <div className="border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Tax Invoices</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-950">{dashboard.invoices.length}</div>
            </div>
            <div className="border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Printing Enquiries &amp; Quotes</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-950">
                {dashboard.enquiries.length + dashboard.quotations.length}
              </div>
            </div>
            <div className="border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Appointments</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-950">{dashboard.appointments.length}</div>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-4">
            {dashboard.orders.length === 0 ? (
              <p className="text-sm text-slate-600">You have not placed any orders yet.</p>
            ) : (
              dashboard.orders.map((ord) => (
                <div key={ord.id} className="border border-slate-200 rounded-lg p-5 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-mono font-bold text-[#1A1A5E]">{ord.orderNumber}</div>
                      <div className="text-xs text-slate-500">
                        {new Date(ord.createdAt).toLocaleString('en-IN')} · {ord.orderType} · Status: <strong className="uppercase text-slate-900">{ord.status}</strong>
                      </div>
                    </div>
                    <div className="font-mono font-bold text-slate-950 tabular-nums">{formatINR(ord.totalPaise)}</div>
                  </div>
                  <div className="mt-3 text-xs text-slate-600">
                    Items: {ord.items.map((i) => `${i.name} (×${i.quantity})`).join(', ')}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'downloads' && (
          <div className="space-y-4">
            {paidOrders.length === 0 ? (
              <p className="text-sm text-slate-600">Verified paid digital purchases will appear here with secure download links.</p>
            ) : (
              paidOrders.map((ord) => (
                <div key={ord.id} className="border border-slate-200 rounded-lg p-5 bg-white">
                  <div className="text-xs font-mono text-slate-500">Order {ord.orderNumber}</div>
                  <ul className="mt-3 divide-y divide-slate-100">
                    {ord.items.map((item) => (
                      <li key={item.productId} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <div className="text-sm font-bold text-slate-900">{item.name}</div>
                          <div className="text-xs text-slate-500">
                            Downloads used: {ord.downloadCountUsed?.[item.productId] || 0}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSignedDownload('paid_product', item.productId, ord.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#D6231F] rounded hover:bg-[#B11B18]"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'invoices' && (
          <div className="space-y-3">
            {dashboard.invoices.length === 0 ? (
              <p className="text-sm text-slate-600">Official GST Tax Invoices for completed orders will appear here.</p>
            ) : (
              dashboard.invoices.map((inv) => (
                <div key={inv.id} className="border border-slate-200 rounded-lg p-5 bg-white flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-mono font-bold text-[#1A1A5E]">{inv.invoiceNumber}</div>
                    <div className="text-xs text-slate-500">
                      Date: {inv.invoiceDate} · Order: {inv.orderNumber} · Total: <strong className="font-mono text-slate-900">{formatINR(inv.totalPaise)}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSignedDownload('invoice', inv.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B4A99] rounded hover:bg-[#1A1A5E]"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Download Official PDF</span>
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'quotations' && (
          <div className="space-y-4">
            {dashboard.quotations.length === 0 ? (
              <p className="text-sm text-slate-600">Prepared printing quotations will appear here when issued by Lakshmi Printers.</p>
            ) : (
              dashboard.quotations.map((q) => (
                <div key={q.id} className="border border-slate-200 rounded-lg p-5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="font-mono font-bold text-[#1A1A5E]">{q.quotationNumber}</div>
                    <div className="text-xs text-slate-500">
                      Enquiry {q.enquiryRef} · Valid until {q.validUntil} · Status: <strong>{q.status}</strong> · Total: <strong className="font-mono text-slate-900">{formatINR(q.totalPaise)}</strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleSignedDownload('quotation', q.id)}
                      className="px-3 py-2 text-xs font-semibold text-[#0B4A99] border border-[#0B4A99] rounded"
                    >
                      Quotation PDF
                    </button>
                    {q.status === 'Sent' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleQuoteDecision(q.id, 'Accepted')}
                          className="px-3 py-2 text-xs font-semibold text-white bg-emerald-700 rounded"
                        >
                          Accept Quote
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuoteDecision(q.id, 'Rejected')}
                          className="px-3 py-2 text-xs font-semibold text-[#D6231F] border border-[#D6231F] rounded"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'appointments' && (
          <div className="space-y-3">
            {dashboard.appointments.length === 0 ? (
              <p className="text-sm text-slate-600">No appointments scheduled yet.</p>
            ) : (
              dashboard.appointments.map((apt) => (
                <div key={apt.id} className="border border-slate-200 rounded-lg p-5 bg-white">
                  <div className="font-mono text-xs text-slate-500">{apt.bookingRef} · {apt.status}</div>
                  <div className="mt-1 font-bold text-slate-900">{apt.appointmentType}</div>
                  <div className="text-xs text-slate-600 mt-1">{apt.date} · {apt.timeSlot}</div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div className="max-w-2xl space-y-6">
            <form onSubmit={handleSaveProfile} className="border border-slate-200 rounded-lg p-6 bg-white space-y-4">
              <h2 className="text-lg font-bold font-display">Profile &amp; Saved Billing Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="p-name" className="block text-xs font-semibold text-slate-700">Full Name</label>
                  <input id="p-name" required value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
                </div>
                <div>
                  <label htmlFor="p-mobile" className="block text-xs font-semibold text-slate-700">Mobile</label>
                  <input id="p-mobile" value={profileForm.mobile} onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
                </div>
                <div>
                  <label htmlFor="p-company" className="block text-xs font-semibold text-slate-700">Company</label>
                  <input id="p-company" value={profileForm.company} onChange={(e) => setProfileForm({ ...profileForm, company: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
                </div>
                <div>
                  <label htmlFor="p-gstin" className="block text-xs font-semibold text-slate-700">GSTIN</label>
                  <input id="p-gstin" value={profileForm.gstin} onChange={(e) => setProfileForm({ ...profileForm, gstin: e.target.value.toUpperCase() })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono" />
                </div>
              </div>
              <div>
                <label htmlFor="p-addr" className="block text-xs font-semibold text-slate-700">Billing Address</label>
                <input id="p-addr" value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="p-city" className="block text-xs font-semibold text-slate-700">City</label>
                  <input id="p-city" value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
                </div>
                <div>
                  <label htmlFor="p-state" className="block text-xs font-semibold text-slate-700">State</label>
                  <select id="p-state" value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white">
                    {INDIAN_STATES.map((s) => <option key={s.code} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="p-pin" className="block text-xs font-semibold text-slate-700">PIN Code</label>
                  <input id="p-pin" value={profileForm.pinCode} onChange={(e) => setProfileForm({ ...profileForm, pinCode: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono" />
                </div>
              </div>
              <div className="space-y-2 pt-2 text-xs text-slate-700">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={profileForm.emailOptIn} onChange={(e) => setProfileForm({ ...profileForm, emailOptIn: e.target.checked })} />
                  <span>Receive order &amp; invoice emails</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={profileForm.whatsappOptIn} onChange={(e) => setProfileForm({ ...profileForm, whatsappOptIn: e.target.checked })} />
                  <span>Opt-in to WhatsApp order, quotation &amp; appointment notifications</span>
                </label>
              </div>
              <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B4A99] rounded-md hover:bg-[#1A1A5E]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Profile</span>
              </button>
            </form>

            <div className="border border-slate-200 rounded-lg p-6 bg-white space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-950 font-display">Privacy &amp; Data Controls</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Export a copy of your account history, or erase your saved CRM profile and active communication consents. Statutory GST tax invoices remain archived as required by Indian tax law.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={privacyBusy}
                  onClick={handleExportMyData}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0B4A99] border border-[#0B4A99] rounded-md hover:bg-[#0B4A99]/5 disabled:opacity-60"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Export My Data (JSON)</span>
                </button>
                {!confirmDeleteOpen ? (
                  <button
                    type="button"
                    disabled={privacyBusy}
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="px-4 py-2 text-xs font-semibold text-[#D6231F] border border-red-200 rounded-md hover:bg-red-50 disabled:opacity-60"
                  >
                    Delete Saved Profile Data
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-md bg-red-50 border border-red-200">
                    <span className="text-xs font-medium text-red-900">Confirm erasing CRM profile &amp; consents?</span>
                    <button
                      type="button"
                      disabled={privacyBusy}
                      onClick={handleDeleteAccountData}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#D6231F] rounded hover:bg-[#B11B18]"
                    >
                      Yes, Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(false)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
