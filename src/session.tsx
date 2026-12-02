import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, type User } from 'firebase/auth';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth } from './firebase';
import { cacheBusinessId, watchBusiness, watchProfile } from './data';
import { isDemo, onDemoChange } from './demo';
import type { Business, Profile } from './types';

type Prefs = { hideBalance: boolean; biometricLock: boolean; speakAloud: boolean };
const PREFS_KEY = 'alertapago.prefs';
const DEFAULT_PREFS: Prefs = { hideBalance: false, biometricLock: false, speakAloud: true };

type Session = {
  ready: boolean;
  user: User | null;
  profile: Profile | null;
  business: Business | null;
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  isOwner: boolean;
  prefsLoaded: boolean;
  /** Modo demostración (datos de ejemplo, sin Firebase). */
  demo: boolean;
};

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [business, setBusiness] = useState<Business | null>(null);
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [demo, setDemo] = useState(isDemo());

  useEffect(() => {
    AsyncStorage.getItem(PREFS_KEY)
      .then((s) => s && setPrefsState({ ...DEFAULT_PREFS, ...JSON.parse(s) }))
      .finally(() => setPrefsLoaded(true));
    const offDemo = onDemoChange(() => setDemo(isDemo()));
    const offAuth = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      setAuthReady(true);
    });
    return () => {
      offDemo();
      offAuth();
    };
  }, []);

  // En modo demostración se usa un usuario ficticio en lugar del de Firebase.
  useEffect(() => {
    const u = demo ? ({ uid: 'demo', email: 'demo@alertapago.pe' } as User) : firebaseUser;
    setUser(u);
    if (!u) {
      setProfile(null);
      setBusiness(null);
    }
  }, [demo, firebaseUser]);

  useEffect(() => {
    if (!user) return;
    setProfile(undefined);
    return watchProfile(user.uid, setProfile);
  }, [user, demo]);

  useEffect(() => {
    if (!profile?.businessId) return;
    if (!demo) cacheBusinessId(profile.businessId);
    return watchBusiness(profile.businessId, setBusiness);
  }, [profile?.businessId, demo]);

  const setPrefs = (p: Partial<Prefs>) =>
    setPrefsState((old) => {
      const next = { ...old, ...p };
      AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next));
      return next;
    });

  // Recién registrado: el perfil puede tardar un instante en existir.
  const ready = authReady && prefsLoaded && (!user || (profile !== undefined && (!profile || business !== null)));

  return (
    <Ctx.Provider value={{ ready, user, profile: profile ?? null, business, prefs, setPrefs, isOwner: profile?.role === 'owner', prefsLoaded, demo }}>
      {children}
    </Ctx.Provider>
  );
}

export function useSession(): Session {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession fuera de SessionProvider');
  return s;
}
