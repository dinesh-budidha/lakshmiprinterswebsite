import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, User } from 'firebase/auth';
import { auth } from './firebase';

/**
 * Exact 14 Gmail OAuth scopes configured for this application.
 * Kept isolated from public shopper login (`googleProvider` in ./firebase)
 * so storefront customers are never prompted for mailbox access.
 */
export const GMAIL_SCOPES: readonly string[] = [
  'https://mail.google.com/',
  'https://www.googleapis.com/auth/gmail.addons.current.action.compose',
  'https://www.googleapis.com/auth/gmail.addons.current.message.action',
  'https://www.googleapis.com/auth/gmail.addons.current.message.metadata',
  'https://www.googleapis.com/auth/gmail.addons.current.message.readonly',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.insert',
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/gmail.metadata',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.settings.basic',
  'https://www.googleapis.com/auth/gmail.settings.sharing',
];

const gmailProvider = new GoogleAuthProvider();
for (const scope of GMAIL_SCOPES) {
  gmailProvider.addScope(scope);
}
gmailProvider.setCustomParameters({
  prompt: 'consent select_account',
});

// Strictly in-memory OAuth access token cache (never localStorage or sessionStorage).
let isSigningIn = false;
let cachedGmailAccessToken: string | null = null;

export const initGmailAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedGmailAccessToken) {
        onAuthSuccess?.(user, cachedGmailAccessToken);
      } else if (!isSigningIn) {
        cachedGmailAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedGmailAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const signInWithGmailPopup = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, gmailProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Gmail access token from Google authentication.');
    }
    cachedGmailAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedGmailAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getGmailAccessToken = async (): Promise<string | null> => {
  return cachedGmailAccessToken;
};

export const clearGmailAccessToken = (): void => {
  cachedGmailAccessToken = null;
};

export const logoutGmail = async (): Promise<void> => {
  cachedGmailAccessToken = null;
  await auth.signOut();
};
