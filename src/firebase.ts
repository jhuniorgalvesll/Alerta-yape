import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = Boolean(config.apiKey && config.projectId);

const first = getApps().length === 0;
export const app = first ? initializeApp(firebaseConfigured ? config : { ...config, apiKey: 'sin-configurar', projectId: 'sin-configurar' }) : getApp();

// En el navegador Firebase guarda la sesión por su cuenta; en iOS/Android se usa AsyncStorage.
// getReactNativePersistence solo existe en el build "react-native" de firebase/auth.
const rnPersistence = (FirebaseAuth as unknown as {
  getReactNativePersistence?: (s: typeof AsyncStorage) => FirebaseAuth.Persistence;
}).getReactNativePersistence;

export const auth: FirebaseAuth.Auth = first && Platform.OS !== 'web' && rnPersistence
  ? FirebaseAuth.initializeAuth(app, { persistence: rnPersistence(AsyncStorage) })
  : FirebaseAuth.getAuth(app);
export const db = getFirestore(app);
