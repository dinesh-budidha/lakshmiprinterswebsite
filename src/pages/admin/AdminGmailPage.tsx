import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Archive,
  FileEdit,
  Inbox,
  Loader2,
  LogOut,
  Mail,
  MailOpen,
  Paperclip,
  RefreshCw,
  Reply,
  Search,
  Send,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useAdmin } from './AdminLayout';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../lib/gst';
import {
  clearGmailAccessToken,
  initGmailAuth,
  logoutGmail,
  signInWithGmailPopup,
} from '../../lib/gmailAuth';
import {
  ComposeEmailInput,
  createGmailDraft,
  deleteGmailMessage,
  extractEmailAddressFromHeader,
  fetchGmailProfile,
  getGmailMessage,
  GmailAuthExpiredError,
  GmailDraftSummary,
  GmailLabel,
  GmailMessageDetail,
  GmailMessageSummary,
  GmailProfile,
  listGmailDrafts,
  listGmailLabels,
  listGmailMessages,
  modifyGmailMessageLabels,
  sendGmailMessage,
  trashGmailMessage,
} from '../../lib/gmailClient';
import { GmailSignInButton } from '../../components/GmailSignInButton';
import { ConfirmActionModal } from '../../components/ConfirmActionModal';

interface PendingMutation {
  title: string;
  description: string;
  details?: Array<{ label: string; value: string }>;
  confirmLabel: string;
  destructive?: boolean;
  execute: (accessToken: string) => Promise<void>;
}

const SYSTEM_TABS = [
  { id: 'INBOX', label: 'Inbox' },
  { id: 'STARRED', label: 'Starred' },
  { id: 'SENT', label: 'Sent' },
  { id: 'DRAFT', label: 'Drafts' },
  { id: 'TRASH', label: 'Trash' },
];

function formatGmailAuthError(err: unknown): { message: string; showOAuthHelp: boolean } {
  const raw = err instanceof Error ? err.message : String(err || '');
  const code = (err as { code?: string })?.code || '';
  const combined = `${code} ${raw}`.toLowerCase();

  if (combined.includes('access_denied') || combined.includes('verification process') || combined.includes('developer-approved')) {
    return {
      message:
        'Google blocked sign-in (Error 403: access_denied) because the OAuth app is in Testing mode and this Gmail address is not approved as a test user yet.',
      showOAuthHelp: true,
    };
  }
  if (combined.includes('popup-closed-by-user') || combined.includes('cancelled-popup-request')) {
    return {
      message:
        'The Google sign-in popup was closed before completing authorization. If Google showed "Access blocked / Error 403: access_denied", add your Gmail under Test users in Google Cloud Console first.',
      showOAuthHelp: true,
    };
  }
  if (combined.includes('popup-blocked')) {
    return {
      message: 'Browser blocked the Google sign-in popup. Please allow pop-ups for this site and try again.',
      showOAuthHelp: false,
    };
  }
  if (combined.includes('unauthorized-domain')) {
    return {
      message:
        'This website domain is not listed in Firebase Authorized Domains. Add your Vercel domain under Firebase Console → Authentication → Settings → Authorized domains.',
      showOAuthHelp: true,
    };
  }
  return {
    message: raw || 'Google sign-in was cancelled or blocked. Please allow pop-ups and try again.',
    showOAuthHelp: false,
  };
}

export function AdminGmailPage() {
  const { overview } = useAdmin();
  const { showToast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  // Auth state gated cleanly per Workspace OAuth pattern
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [showOAuthHelp, setShowOAuthHelp] = useState(false);

  // Live Gmail data state
  const [profile, setProfile] = useState<GmailProfile | null>(null);
  const [labels, setLabels] = useState<GmailLabel[]>([]);
  const [activeLabel, setActiveLabel] = useState<string>('INBOX');
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [drafts, setDrafts] = useState<GmailDraftSummary[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<GmailMessageDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Compose / Reply drawer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [composeForm, setComposeForm] = useState<ComposeEmailInput>({
    to: '',
    cc: '',
    subject: '',
    body: '',
  });

  // Mandatory confirmation dialog for every mutating / destructive Gmail operation
  const [pendingMutation, setPendingMutation] = useState<PendingMutation | null>(null);
  const [mutationBusy, setMutationBusy] = useState(false);

  const prefillTo = searchParams.get('to') || '';
  const prefillSubject = searchParams.get('subject') || '';
  const prefillBody = searchParams.get('body') || '';

  useEffect(() => {
    if (prefillTo || prefillSubject || prefillBody) {
      setComposeForm({
        to: prefillTo,
        cc: '',
        subject: prefillSubject,
        body: prefillBody,
      });
      setComposerOpen(true);
    }
  }, [prefillTo, prefillSubject, prefillBody]);

  useEffect(() => {
    const unsubscribe = initGmailAuth(
      (signedInUser, accessToken) => {
        setGoogleUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setGoogleUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleApiFailure = useCallback((err: unknown) => {
    if (err instanceof GmailAuthExpiredError) {
      clearGmailAccessToken();
      setToken(null);
      setNeedsAuth(true);
      setAuthNotice(err.message);
      setApiError(null);
      return;
    }
    setApiError(err instanceof Error ? err.message : 'Unable to reach Gmail API.');
  }, []);

  const loadMailbox = useCallback(
    async (
      accessToken: string,
      labelId: string,
      query: string,
      appendPageToken?: string
    ) => {
      if (appendPageToken) {
        setLoadingMore(true);
      } else {
        setLoadingList(true);
        setApiError(null);
      }

      try {
        if (!profile && !appendPageToken) {
          const [prof, lbls] = await Promise.all([
            fetchGmailProfile(accessToken),
            listGmailLabels(accessToken),
          ]);
          setProfile(prof);
          setLabels(lbls);
        }

        if (labelId === 'DRAFT') {
          const draftItems = await listGmailDrafts(accessToken, 20);
          setDrafts(draftItems);
          setMessages([]);
          setNextPageToken(undefined);
        } else {
          const res = await listGmailMessages(accessToken, {
            labelId,
            q: query,
            maxResults: 20,
            pageToken: appendPageToken,
          });
          if (appendPageToken) {
            setMessages((prev) => [...prev, ...res.messages]);
          } else {
            setMessages(res.messages);
          }
          setNextPageToken(res.nextPageToken);
          setDrafts([]);
        }
      } catch (err) {
        handleApiFailure(err);
      } finally {
        setLoadingList(false);
        setLoadingMore(false);
      }
    },
    [handleApiFailure, profile]
  );

  useEffect(() => {
    if (!needsAuth && token) {
      loadMailbox(token, activeLabel, activeQuery);
    }
  }, [needsAuth, token, activeLabel, activeQuery, loadMailbox]);

  const handleOpenMessage = useCallback(
    async (messageId: string) => {
      if (!token) return;
      setSelectedId(messageId);
      setLoadingDetail(true);
      setApiError(null);
      try {
        const detail = await getGmailMessage(token, messageId);
        setSelectedMessage(detail);
      } catch (err) {
        handleApiFailure(err);
      } finally {
        setLoadingDetail(false);
      }
    },
    [token, handleApiFailure]
  );

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    setShowOAuthHelp(false);
    setApiError(null);
    try {
      const result = await signInWithGmailPopup();
      setGoogleUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
    } catch (err) {
      const formatted = formatGmailAuthError(err);
      setAuthNotice(formatted.message);
      setShowOAuthHelp(formatted.showOAuthHelp);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleDisconnectGmail = async () => {
    await logoutGmail();
    setProfile(null);
    setLabels([]);
    setMessages([]);
    setDrafts([]);
    setSelectedMessage(null);
    setSelectedId(null);
    setToken(null);
    setGoogleUser(null);
    setNeedsAuth(true);
    showToast('Disconnected Gmail session.');
  };

  const userLabels = useMemo(
    () => labels.filter((l) => l.type === 'user'),
    [labels]
  );

  const orders = overview?.store.orders || [];
  const enquiries = overview?.store.enquiries || [];
  const emailTemplates = overview?.store.emailTemplates || [];

  function handleQuickFillFromCrm(selectionValue: string) {
    if (!selectionValue) return;
    const [kind, id] = selectionValue.split(':');
    if (kind === 'enquiry') {
      const enq = enquiries.find((e) => e.id === id);
      if (!enq) return;
      setComposeForm({
        to: enq.email,
        cc: '',
        subject: `Quotation Update (${enq.referenceNumber}) — ${enq.productName} | Lakshmi Printers`,
        body: `Dear ${enq.customerName},\n\nThank you for your printing enquiry (${enq.referenceNumber}) for ${enq.quantity} × ${enq.productName}.\n\nPlease let us know if you would like any adjustments to paper stock, dimensions, or finishing before we finalize production.\n\nWarm regards,\nLakshmi Printers\nMedchal, Hyderabad · +91 89858 27977`,
      });
    } else if (kind === 'order') {
      const ord = orders.find((o) => o.id === id);
      if (!ord) return;
      setComposeForm({
        to: ord.billing.email,
        cc: '',
        subject: `Order ${ord.orderNumber} Update — Lakshmi Printers`,
        body: `Dear ${ord.billing.fullName},\n\nHere is an update regarding your order ${ord.orderNumber} (Total: ${formatINR(ord.totalPaise)}, Status: ${ord.status.toUpperCase()}).\n\nItems:\n${ord.items.map((item) => `- ${item.name} × ${item.quantity}`).join('\n')}\n\nThank you for choosing Lakshmi Printers.\n\nWarm regards,\nLakshmi Printers\nPlot No. 12-93, Medchal Check-Post, Hyderabad 501401`,
      });
    } else if (kind === 'template') {
      const tpl = emailTemplates.find((t) => t.id === id);
      if (!tpl) return;
      setComposeForm((prev) => ({
        ...prev,
        subject: tpl.subject || prev.subject,
        body: tpl.body,
      }));
    }
  }

  function startReply(detail: GmailMessageDetail) {
    const replyTarget = detail.replyTo || detail.from;
    const toEmail = extractEmailAddressFromHeader(replyTarget);
    const subjectLine = detail.subject.toLowerCase().startsWith('re:')
      ? detail.subject
      : `Re: ${detail.subject}`;
    setComposeForm({
      to: toEmail,
      cc: '',
      subject: subjectLine,
      threadId: detail.threadId,
      inReplyTo: detail.messageIdHeader || undefined,
      references: detail.messageIdHeader || undefined,
      body: `\n\n--- On ${detail.date}, ${detail.from} wrote ---\n${detail.bodyText}`,
    });
    setComposerOpen(true);
  }

  function requestSendConfirmation(e: React.FormEvent) {
    e.preventDefault();
    if (!composeForm.to.trim() || !composeForm.subject.trim() || !composeForm.body.trim()) {
      showToast('Recipient, subject, and message body are required.');
      return;
    }
    setPendingMutation({
      title: 'Send email via Gmail?',
      description:
        'This will send an email directly from your connected Google account to the recipient below.',
      details: [
        { label: 'To', value: composeForm.to.trim() },
        ...(composeForm.cc?.trim() ? [{ label: 'Cc', value: composeForm.cc.trim() }] : []),
        { label: 'Subject', value: composeForm.subject.trim() },
      ],
      confirmLabel: 'Confirm & Send Email',
      execute: async (accessToken) => {
        await sendGmailMessage(accessToken, composeForm);
        setComposerOpen(false);
        setComposeForm({ to: '', cc: '', subject: '', body: '' });
        if (searchParams.toString()) {
          setSearchParams({}, { replace: true });
        }
        showToast('Email sent via Gmail.');
        await loadMailbox(accessToken, activeLabel, activeQuery);
      },
    });
  }

  function requestSaveDraftConfirmation() {
    if (!composeForm.to.trim() && !composeForm.subject.trim() && !composeForm.body.trim()) {
      showToast('Enter recipient, subject, or message body before saving a draft.');
      return;
    }
    setPendingMutation({
      title: 'Save Gmail Draft?',
      description: 'Save this message as a draft inside your connected Gmail account.',
      details: [
        { label: 'To', value: composeForm.to.trim() || '(Blank)' },
        { label: 'Subject', value: composeForm.subject.trim() || '(No Subject)' },
      ],
      confirmLabel: 'Save Draft',
      execute: async (accessToken) => {
        await createGmailDraft(accessToken, composeForm);
        showToast('Saved message to Gmail Drafts.');
        if (activeLabel === 'DRAFT') {
          await loadMailbox(accessToken, 'DRAFT', activeQuery);
        }
      },
    });
  }

  function requestToggleReadConfirmation(detail: GmailMessageDetail) {
    const markUnread = !detail.isUnread;
    setPendingMutation({
      title: markUnread ? 'Mark email as unread?' : 'Mark email as read?',
      description: `Update Gmail read status for "${detail.subject}".`,
      details: [{ label: 'From', value: detail.from }],
      confirmLabel: markUnread ? 'Mark Unread' : 'Mark Read',
      execute: async (accessToken) => {
        await modifyGmailMessageLabels(accessToken, detail.id, {
          addLabelIds: markUnread ? ['UNREAD'] : [],
          removeLabelIds: markUnread ? [] : ['UNREAD'],
        });
        showToast(markUnread ? 'Marked unread' : 'Marked read');
        await Promise.all([
          handleOpenMessage(detail.id),
          loadMailbox(accessToken, activeLabel, activeQuery),
        ]);
      },
    });
  }

  function requestToggleStarConfirmation(detail: GmailMessageDetail) {
    const addStar = !detail.isStarred;
    setPendingMutation({
      title: addStar ? 'Star email in Gmail?' : 'Remove star from email?',
      description: `Update Gmail star flag for "${detail.subject}".`,
      details: [{ label: 'From', value: detail.from }],
      confirmLabel: addStar ? 'Add Star' : 'Remove Star',
      execute: async (accessToken) => {
        await modifyGmailMessageLabels(accessToken, detail.id, {
          addLabelIds: addStar ? ['STARRED'] : [],
          removeLabelIds: addStar ? [] : ['STARRED'],
        });
        showToast(addStar ? 'Starred in Gmail' : 'Star removed');
        await Promise.all([
          handleOpenMessage(detail.id),
          loadMailbox(accessToken, activeLabel, activeQuery),
        ]);
      },
    });
  }

  function requestArchiveConfirmation(detail: GmailMessageDetail) {
    setPendingMutation({
      title: 'Archive email?',
      description:
        'Remove the INBOX label from this conversation. It will remain accessible under Sent or All Mail.',
      details: [
        { label: 'Subject', value: detail.subject },
        { label: 'From', value: detail.from },
      ],
      confirmLabel: 'Archive Message',
      execute: async (accessToken) => {
        await modifyGmailMessageLabels(accessToken, detail.id, {
          removeLabelIds: ['INBOX'],
        });
        setSelectedMessage(null);
        setSelectedId(null);
        showToast('Email archived.');
        await loadMailbox(accessToken, activeLabel, activeQuery);
      },
    });
  }

  function requestTrashConfirmation(detail: GmailMessageDetail) {
    setPendingMutation({
      title: 'Move email to Gmail Trash?',
      description: 'Move this email to Trash in your connected Gmail account.',
      details: [
        { label: 'Subject', value: detail.subject },
        { label: 'From', value: detail.from },
      ],
      confirmLabel: 'Move to Trash',
      destructive: true,
      execute: async (accessToken) => {
        await trashGmailMessage(accessToken, detail.id);
        setSelectedMessage(null);
        setSelectedId(null);
        showToast('Moved message to Gmail Trash.');
        await loadMailbox(accessToken, activeLabel, activeQuery);
      },
    });
  }

  function requestPermanentDeleteConfirmation(detail: GmailMessageDetail) {
    setPendingMutation({
      title: 'Permanently delete email?',
      description:
        'This permanently deletes the message from your Gmail mailbox and cannot be undone.',
      details: [
        { label: 'Subject', value: detail.subject },
        { label: 'From', value: detail.from },
      ],
      confirmLabel: 'Delete Forever',
      destructive: true,
      execute: async (accessToken) => {
        await deleteGmailMessage(accessToken, detail.id);
        setSelectedMessage(null);
        setSelectedId(null);
        showToast('Email permanently deleted from Gmail.');
        await loadMailbox(accessToken, activeLabel, activeQuery);
      },
    });
  }

  async function executePendingMutation() {
    if (!pendingMutation || !token) return;
    setMutationBusy(true);
    try {
      await pendingMutation.execute(token);
      setPendingMutation(null);
    } catch (err) {
      setPendingMutation(null);
      handleApiFailure(err);
    } finally {
      setMutationBusy(false);
    }
  }

  if (isCheckingAuth) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 flex flex-col items-center justify-center gap-3 text-sm text-[#64748B]">
        <Loader2 className="w-6 h-6 animate-spin text-[#0B4A99]" />
        <span>Checking Gmail connection...</span>
      </div>
    );
  }

  if (needsAuth || !token) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-sm overflow-hidden">
          <div className="cmyk-rule h-1" />
          <div className="p-5 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start gap-3.5 sm:gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center shrink-0">
                <Mail className="w-6 h-6 text-[#0B4A99]" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-[#0F172A]">
                  Connect Business Gmail Account
                </h2>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Authorize read, draft, label, and send access for{' '}
                  <span className="font-semibold text-[#0F172A]">
                    lakshmiprinters7977@gmail.com
                  </span>{' '}
                  or your administrator Google mailbox to manage customer quote replies, invoice
                  follow-ups, and production updates directly from the console.
                </p>
              </div>
            </div>

            {prefillTo && (
              <div className="rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] p-3.5 text-xs text-[#1E3A8A]">
                A customer email draft to <span className="font-semibold">{prefillTo}</span> is
                queued and will open in the composer immediately after you sign in.
              </div>
            )}

            {authNotice && (
              <div className="space-y-3">
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
                  <span>{authNotice}</span>
                </div>
                {showOAuthHelp && (
                  <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1.5">
                    <div className="font-semibold">How to fix Google OAuth access (one-time setup):</div>
                    <ol className="list-decimal list-inside space-y-1 text-amber-900">
                      <li>
                        Open Google Cloud Console for project{' '}
                        <span className="font-mono font-semibold">gen-lang-client-0747938289</span>.
                      </li>
                      <li>
                        Go to <strong>APIs &amp; Services → OAuth consent screen → Audience / Test users</strong>.
                      </li>
                      <li>
                        Add <span className="font-mono font-semibold">lakshmiprinters7977@gmail.com</span>{' '}
                        (and <span className="font-mono">dineshgoudb@gmail.com</span>) as Test users and click <strong>Save</strong>.
                      </li>
                      <li>
                        Alternatively, complete Google OAuth verification and publish the app to Production.
                      </li>
                    </ol>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#475569]">
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="font-semibold text-[#0F172A] mb-1">Live Inbox & Labels</div>
                Read customer messages, inspect attachments, and search threads by label.
              </div>
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="font-semibold text-[#0F172A] mb-1">CRM-Linked Composer</div>
                Prefill customer enquiries, order totals, and quote replies in one click.
              </div>
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="font-semibold text-[#0F172A] mb-1">Confirmed Actions</div>
                Every send, draft, label edit, or deletion asks for explicit confirmation.
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0]">
              <GmailSignInButton
                onClick={handleLogin}
                disabled={isLoggingIn}
                label={isLoggingIn ? 'Connecting Google Account...' : 'Sign in with Google'}
              />
              <span className="text-[11px] text-[#64748B]">
                Tokens stay strictly in memory for this session and are never stored in browser
                storage.
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Connected Mailbox Header */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5 text-[#0B4A99]" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#0F172A] truncate">
              {profile?.emailAddress || googleUser?.email || 'Connected Gmail'}
            </div>
            <div className="text-xs text-[#64748B]">
              {profile
                ? `${profile.messagesTotal.toLocaleString('en-IN')} messages · ${profile.threadsTotal.toLocaleString('en-IN')} threads`
                : 'Live Gmail API connection'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setComposeForm({ to: '', cc: '', subject: '', body: '' });
              setComposerOpen(true);
            }}
            className="h-9 px-3.5 rounded-lg bg-[#D6231F] hover:bg-[#B11B18] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FileEdit className="w-3.5 h-3.5" />
            Compose Email
          </button>
          <button
            type="button"
            onClick={() => loadMailbox(token, activeLabel, activeQuery)}
            disabled={loadingList}
            className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleDisconnectGmail}
            className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#475569] hover:text-[#D6231F] hover:border-red-200 inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Disconnect
          </button>
        </div>
      </div>

      {/* Inline API Error Banner */}
      {apiError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-red-800"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={() => loadMailbox(token, activeLabel, activeQuery)}
            className="px-3 py-1 rounded bg-white border border-red-300 font-semibold text-red-700 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* Composer Card */}
      {composerOpen && (
        <form
          onSubmit={requestSendConfirmation}
          className="bg-white border-2 border-[#0B4A99] rounded-xl p-5 space-y-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">
                {composeForm.threadId ? 'Reply via Gmail' : 'New Gmail Message'}
              </h3>
              <p className="text-[11px] text-[#64748B]">
                Review details carefully. Clicking Send or Save Draft requires confirmation.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Prefill from Lakshmi Printers CRM"
                defaultValue=""
                onChange={(e) => {
                  handleQuickFillFromCrm(e.target.value);
                  e.target.value = '';
                }}
                className="h-8 px-2.5 rounded-lg border border-[#CBD5E1] text-xs bg-[#F8FAFC] text-[#334155]"
              >
                <option value="">Prefill from Store CRM...</option>
                {enquiries.slice(0, 8).map((enq) => (
                  <option key={enq.id} value={`enquiry:${enq.id}`}>
                    Enquiry {enq.referenceNumber} — {enq.customerName}
                  </option>
                ))}
                {orders.slice(0, 8).map((ord) => (
                  <option key={ord.id} value={`order:${ord.id}`}>
                    Order {ord.orderNumber} — {ord.billing.fullName}
                  </option>
                ))}
                {emailTemplates.map((tpl) => (
                  <option key={tpl.id} value={`template:${tpl.id}`}>
                    Template: {tpl.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close composer"
                className="p-1.5 rounded text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="gmail-compose-to"
                className="block text-xs font-semibold text-[#334155] mb-1"
              >
                To
              </label>
              <input
                id="gmail-compose-to"
                type="email"
                required
                value={composeForm.to}
                onChange={(e) => setComposeForm((p) => ({ ...p, to: e.target.value }))}
                placeholder="customer@example.com"
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="gmail-compose-cc"
                className="block text-xs font-semibold text-[#334155] mb-1"
              >
                Cc (Optional)
              </label>
              <input
                id="gmail-compose-cc"
                type="text"
                value={composeForm.cc || ''}
                onChange={(e) => setComposeForm((p) => ({ ...p, cc: e.target.value }))}
                placeholder="optional@example.com"
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="gmail-compose-subject"
              className="block text-xs font-semibold text-[#334155] mb-1"
            >
              Subject
            </label>
            <input
              id="gmail-compose-subject"
              type="text"
              required
              value={composeForm.subject}
              onChange={(e) => setComposeForm((p) => ({ ...p, subject: e.target.value }))}
              placeholder="Quotation / Invoice / Order Status"
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="gmail-compose-body"
              className="block text-xs font-semibold text-[#334155] mb-1"
            >
              Message
            </label>
            <textarea
              id="gmail-compose-body"
              rows={7}
              required
              value={composeForm.body}
              onChange={(e) => setComposeForm((p) => ({ ...p, body: e.target.value }))}
              placeholder="Write your email..."
              className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={requestSaveDraftConfirmation}
              className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
            >
              Save Draft
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1A1A5E] hover:bg-[#0B4A99] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              Review & Send Email
            </button>
          </div>
        </form>
      )}

      {/* Label Tabs & Search Controls */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {SYSTEM_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveLabel(tab.id);
                  setSelectedId(null);
                  setSelectedMessage(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeLabel === tab.id
                    ? 'bg-[#1A1A5E] text-white'
                    : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#E2E8F0]/60'
                }`}
              >
                {tab.label}
              </button>
            ))}

            {userLabels.slice(0, 6).map((lbl) => (
              <button
                key={lbl.id}
                type="button"
                onClick={() => {
                  setActiveLabel(lbl.id);
                  setSelectedId(null);
                  setSelectedMessage(null);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeLabel === lbl.id
                    ? 'bg-[#0B4A99] text-white'
                    : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#E2E8F0]/60'
                }`}
              >
                <Tag className="w-3 h-3" />
                {lbl.name}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveQuery(searchInput.trim());
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-2.5" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search Gmail (e.g. quote, GST, client)"
                aria-label="Search Gmail messages"
                className="h-8 pl-8 pr-3 rounded-lg border border-[#CBD5E1] text-xs w-60"
              />
            </div>
            <button
              type="submit"
              className="h-8 px-3 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
            >
              Search
            </button>
            {activeQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveQuery('');
                }}
                className="h-8 px-2.5 rounded-lg border border-[#CBD5E1] text-xs text-[#475569]"
              >
                Clear
              </button>
            )}
          </form>
        </div>
      </div>

      {/* Master-Detail Mailbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Message / Draft List */}
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>
              {activeLabel === 'DRAFT'
                ? `Saved Drafts (${drafts.length})`
                : `${activeLabel} (${messages.length})`}
            </span>
            {activeQuery && <span className="text-[#0B4A99]">Filter: "{activeQuery}"</span>}
          </div>

          {loadingList ? (
            <div className="p-4 space-y-3" aria-label="Loading emails">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-16 rounded-lg bg-[#F1F5F9] animate-pulse"
                />
              ))}
            </div>
          ) : activeLabel === 'DRAFT' ? (
            drafts.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#64748B] space-y-2">
                <Inbox className="w-6 h-6 mx-auto text-[#94A3B8]" />
                <p>No saved drafts in your Gmail account.</p>
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {drafts.map((d) => (
                  <li key={d.draftId}>
                    <button
                      type="button"
                      onClick={() => {
                        setComposeForm({
                          to: d.message.to,
                          cc: '',
                          subject: d.message.subject === '(No Subject)' ? '' : d.message.subject,
                          body: d.bodyText,
                        });
                        setComposerOpen(true);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#D6231F]">Draft</span>
                        <span className="text-[11px] text-[#64748B]">
                          {d.message.to || 'No recipient'}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-[#0F172A] truncate mt-0.5">
                        {d.message.subject}
                      </div>
                      <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                        {d.message.snippet}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : messages.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#64748B] space-y-2">
              <Inbox className="w-6 h-6 mx-auto text-[#94A3B8]" />
              <p>No messages found in {activeLabel.toLowerCase()}.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] max-h-[640px] overflow-y-auto">
              {messages.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleOpenMessage(m.id)}
                  className={`w-full text-left px-4 py-3 hover:bg-[#F8FAFC] transition-colors ${
                    selectedId === m.id ? 'bg-[#EFF6FF]/70 border-l-2 border-[#0B4A99]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs truncate ${
                        m.isUnread ? 'font-bold text-[#0F172A]' : 'font-medium text-[#334155]'
                      }`}
                    >
                      {m.from}
                    </span>
                    <span className="text-[11px] text-[#64748B] shrink-0">
                      {m.internalDateMs
                        ? new Date(m.internalDateMs).toLocaleDateString('en-IN')
                        : ''}
                    </span>
                  </div>
                  <div
                    className={`text-xs truncate mt-0.5 ${
                      m.isUnread ? 'font-bold text-[#0F172A]' : 'text-[#1E293B]'
                    }`}
                  >
                    {m.isStarred ? '★ ' : ''}
                    {m.subject}
                  </div>
                  <div className="text-[11px] text-[#64748B] truncate mt-0.5">{m.snippet}</div>
                </button>
              ))}
              {nextPageToken && (
                <div className="p-3 text-center">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => loadMailbox(token, activeLabel, activeQuery, nextPageToken)}
                    className="px-4 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-50"
                  >
                    {loadingMore ? 'Loading more...' : 'Load Older Messages'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Reading Pane */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col min-h-[420px]">
          {loadingDetail ? (
            <div className="p-8 space-y-3">
              <div className="h-5 w-2/3 bg-[#F1F5F9] rounded animate-pulse" />
              <div className="h-4 w-1/2 bg-[#F1F5F9] rounded animate-pulse" />
              <div className="h-40 w-full bg-[#F1F5F9] rounded animate-pulse mt-4" />
            </div>
          ) : !selectedMessage ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-xs text-[#64748B] gap-2">
              <MailOpen className="w-7 h-7 text-[#94A3B8]" />
              <p>Select a Gmail conversation from the list to read, reply, label, or manage it.</p>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div className="p-5 border-b border-[#E2E8F0] space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="text-base font-bold text-[#0F172A] leading-snug">
                    {selectedMessage.subject}
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startReply(selectedMessage)}
                      className="px-2.5 py-1.5 rounded-md bg-[#1A1A5E] hover:bg-[#0B4A99] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Reply className="w-3.5 h-3.5" />
                      Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => requestToggleStarConfirmation(selectedMessage)}
                      className="px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          selectedMessage.isStarred ? 'text-amber-500 fill-amber-400' : ''
                        }`}
                      />
                      {selectedMessage.isStarred ? 'Unstar' : 'Star'}
                    </button>
                    <button
                      type="button"
                      onClick={() => requestToggleReadConfirmation(selectedMessage)}
                      className="px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {selectedMessage.isUnread ? 'Mark Read' : 'Mark Unread'}
                    </button>
                    {selectedMessage.labelIds.includes('INBOX') && (
                      <button
                        type="button"
                        onClick={() => requestArchiveConfirmation(selectedMessage)}
                        className="px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        Archive
                      </button>
                    )}
                    {!selectedMessage.labelIds.includes('TRASH') ? (
                      <button
                        type="button"
                        onClick={() => requestTrashConfirmation(selectedMessage)}
                        className="px-2.5 py-1.5 rounded-md border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Trash
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => requestPermanentDeleteConfirmation(selectedMessage)}
                        className="px-2.5 py-1.5 rounded-md bg-[#D6231F] hover:bg-[#B11B18] text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete Forever
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-xs text-[#475569] space-y-1">
                  <div>
                    <span className="font-semibold text-[#0F172A]">From:</span>{' '}
                    {selectedMessage.from}
                  </div>
                  {selectedMessage.to && (
                    <div>
                      <span className="font-semibold text-[#0F172A]">To:</span>{' '}
                      {selectedMessage.to}
                    </div>
                  )}
                  {selectedMessage.cc && (
                    <div>
                      <span className="font-semibold text-[#0F172A]">Cc:</span>{' '}
                      {selectedMessage.cc}
                    </div>
                  )}
                  <div>
                    <span className="font-semibold text-[#0F172A]">Date:</span>{' '}
                    {selectedMessage.date}
                  </div>
                </div>

                {selectedMessage.attachmentNames.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {selectedMessage.attachmentNames.map((name, i) => (
                      <span
                        key={`${name}-${i}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#334155]"
                      >
                        <Paperclip className="w-3 h-3 text-[#64748B]" />
                        {name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-5 flex-1 overflow-y-auto">
                <pre className="whitespace-pre-wrap break-words font-sans text-sm text-[#1E293B] leading-relaxed">
                  {selectedMessage.bodyText || '(Empty message body)'}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Explicit Confirmation Modal Required Before All Gmail Write/Delete API Calls */}
      <ConfirmActionModal
        open={Boolean(pendingMutation)}
        title={pendingMutation?.title || ''}
        description={pendingMutation?.description || ''}
        details={pendingMutation?.details}
        confirmLabel={pendingMutation?.confirmLabel || 'Confirm'}
        destructive={pendingMutation?.destructive}
        busy={mutationBusy}
        onConfirm={executePendingMutation}
        onCancel={() => {
          if (!mutationBusy) setPendingMutation(null);
        }}
      />
    </div>
  );
}
