import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics, isSupported } from 'firebase/analytics';

export const firebaseConfig = {
  apiKey: 'AIzaSyBDRcWIYKBHANJWDPrx_IGIi0sM7_BrQB8',
  authDomain: 'xevora-cf13b.firebaseapp.com',
  projectId: 'xevora-cf13b',
  storageBucket: 'xevora-cf13b.firebasestorage.app',
  messagingSenderId: '947282340004',
  appId: '1:947282340004:web:e4dd0653c3e25e4d605e31',
  measurementId: 'G-2VDSNPJQG0',
};

export const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics optional in sandboxed browsers
    });
}

export function getFirebaseErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const message = error instanceof Error ? error.message : String(error ?? '');

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet. Enable it in Firebase Console → Authentication → Sign-in method.';
    case 'auth/unauthorized-domain':
      return `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains.`;
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in popup. Please allow popups and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'permission-denied':
      return 'Firestore permission denied. Publish firestore.rules in Firebase Console → Firestore Database → Rules.';
    case 'unavailable':
      return 'Firestore is temporarily unreachable. Check your connection and ensure the database is created in Firebase Console.';
    default:
      if (message.toLowerCase().includes('missing or insufficient permissions')) {
        return 'Firestore permission denied. Publish firestore.rules in Firebase Console → Firestore Database → Rules.';
      }
      return message || 'Something went wrong. Please try again.';
  }
}
