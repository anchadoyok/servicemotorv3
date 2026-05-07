import { getApp, getApps, initializeApp } from "firebase/app";
import type { FirebaseApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.storageBucket &&
    firebaseConfig.messagingSenderId &&
    firebaseConfig.appId,
);

export const firebaseApp: FirebaseApp | null = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const firestore = firebaseApp ? getFirestore(firebaseApp) : null;
export const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null;

let authReadyPromise: Promise<void> | null = null;
let anonymousSessionPromise: Promise<void> | null = null;

export const ensureFirebaseAuth = async () => {
  if (!firebaseAuth) {
    return;
  }

  authReadyPromise ??= new Promise<void>((resolve, reject) => {
    const unsubscribe = onAuthStateChanged(
      firebaseAuth,
      () => {
        unsubscribe();
        resolve();
      },
      (error) => {
        unsubscribe();
        authReadyPromise = null;
        reject(error);
      },
    );
  });

  await authReadyPromise;

  if (firebaseAuth.currentUser) {
    return;
  }

  anonymousSessionPromise ??= signInAnonymously(firebaseAuth)
    .then(() => undefined)
    .catch((error) => {
      anonymousSessionPromise = null;
      throw error;
    });

  return anonymousSessionPromise;
};
