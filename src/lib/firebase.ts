// Client-side Firebase initialization
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getDatabase, Database } from 'firebase/database';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
};

// Initialize Firebase (singleton pattern for client-side)
function initializeFirebase() {
  if (typeof window === 'undefined') {
    // Server-side: return null values
    return {
      app: null as unknown as FirebaseApp,
      auth: null as unknown as Auth,
      db: null as unknown as Firestore,
      realtimeDb: null as unknown as Database,
    };
  }

  // Client-side: initialize if not already done
  const apps = getApps();
  const app = apps.length === 0 ? initializeApp(firebaseConfig) : apps[0];
  
  return {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
    realtimeDb: getDatabase(app),
  };
}

const firebase = initializeFirebase();

export const app = firebase.app;
export const auth = firebase.auth;
export const db = firebase.db;
export const realtimeDb = firebase.realtimeDb;
