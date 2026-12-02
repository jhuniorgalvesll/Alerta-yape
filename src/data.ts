import AsyncStorage from '@react-native-async-storage/async-storage';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  addDoc, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query,
  runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { parsePaymentNotification } from './parser';
import { DEFAULT_ENABLED } from './wallets';
import { demo, isDemo, stopDemo } from './demo';
import type { CapturedNotification } from '../modules/payment-listener';
import type { Business, ExpectedPayment, LinkedDevice, Payment, Profile } from './types';

const BUSINESS_KEY = 'alertapago.businessId';

function randomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export async function cacheBusinessId(id: string | null) {
  if (id) await AsyncStorage.setItem(BUSINESS_KEY, id);
  else await AsyncStorage.removeItem(BUSINESS_KEY);
}

export async function cachedBusinessId(): Promise<string | null> {
  return AsyncStorage.getItem(BUSINESS_KEY);
}

// ---------- Cuentas ----------

export async function registerOwner(name: string, email: string, password: string, businessName: string) {
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const businessRef = doc(collection(db, 'businesses'));
  const joinCode = randomCode();
  await setDoc(businessRef, {
    name: businessName.trim(),
    ownerUid: user.uid,
    joinCode,
    enabledWallets: DEFAULT_ENABLED,
    customApps: {},
    cashierCanSeeTotals: true,
    cashierHistoryDays: 1,
    createdAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'joinCodes', joinCode), { businessId: businessRef.id });
  await setDoc(doc(db, 'users', user.uid), {
    name: name.trim(), email: user.email, role: 'owner', businessId: businessRef.id, createdAt: serverTimestamp(),
  });
  await cacheBusinessId(businessRef.id);
}

export async function registerCashier(name: string, email: string, password: string, code: string) {
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const codeSnap = await getDoc(doc(db, 'joinCodes', code.trim().toUpperCase()));
  if (!codeSnap.exists()) {
    await user.delete().catch(() => {});
    throw new Error('El código del negocio no existe. Pídeselo al dueño (Ajustes > Código para cajeros).');
  }
  const businessId = codeSnap.data().businessId as string;
  await setDoc(doc(db, 'users', user.uid), {
    name: name.trim(), email: user.email, role: 'cashier', businessId, joinCode: code.trim().toUpperCase(),
    createdAt: serverTimestamp(),
  });
  await cacheBusinessId(businessId);
}

export async function login(email: string, password: string) {
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function logout() {
  if (isDemo()) return stopDemo();
  await cacheBusinessId(null);
  await signOut(auth);
}

/** Registra el dispositivo; si un cajero entra desde otro celular se crea una alerta para el dueño. */
export async function registerDevice(profile: Profile, deviceId: string, pushToken: string | null) {
  if (isDemo()) return;
  const ref = doc(db, 'users', profile.uid);
  if (profile.role === 'cashier' && profile.deviceId && profile.deviceId !== deviceId) {
    await addDoc(collection(db, 'businesses', profile.businessId, 'alerts'), {
      type: 'new_device', uid: profile.uid, name: profile.name, createdAt: serverTimestamp(), read: false,
    });
  }
  await updateDoc(ref, {
    deviceId,
    ...(pushToken ? { pushTokens: arrayUnion(pushToken) } : {}),
  });
}

// ---------- Lecturas en tiempo real ----------

export function watchProfile(uid: string, cb: (p: Profile | null) => void) {
  if (isDemo()) return demo.watchProfile(cb);
  return onSnapshot(doc(db, 'users', uid), (s) => cb(s.exists() ? ({ uid, ...s.data() } as Profile) : null));
}

export function watchBusiness(id: string, cb: (b: Business | null) => void) {
  if (isDemo()) return demo.watchBusiness(cb);
  return onSnapshot(doc(db, 'businesses', id), (s) => cb(s.exists() ? ({ id, ...s.data() } as Business) : null));
}

export function watchPayments(businessId: string, from: Date, cb: (p: Payment[]) => void, to?: Date) {
  if (isDemo()) return demo.watchPayments(from, cb, to);
  const clauses = [where('receivedAt', '>=', Timestamp.fromDate(from))];
  if (to) clauses.push(where('receivedAt', '<', Timestamp.fromDate(to)));
  const q = query(collection(db, 'businesses', businessId, 'payments'), ...clauses, orderBy('receivedAt', 'desc'), limit(500));
  return onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Payment)));
}

export function watchExpected(businessId: string, cb: (p: ExpectedPayment[]) => void) {
  if (isDemo()) return demo.watchExpected(cb);
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const q = query(
    collection(db, 'businesses', businessId, 'expected'),
    where('createdAt', '>=', Timestamp.fromDate(since)),
    orderBy('createdAt', 'desc'),
  );
  return onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }) as ExpectedPayment)));
}

export function watchCashiers(businessId: string, cb: (p: Profile[]) => void) {
  if (isDemo()) return demo.watchCashiers(cb);
  const q = query(collection(db, 'users'), where('businessId', '==', businessId), where('role', '==', 'cashier'));
  return onSnapshot(q, (s) => cb(s.docs.map((d) => ({ uid: d.id, ...d.data() }) as Profile)));
}

export function watchAlerts(businessId: string, cb: (a: { id: string; name: string; createdAt: Timestamp }[]) => void) {
  if (isDemo()) return demo.watchAlerts(cb);
  const q = query(collection(db, 'businesses', businessId, 'alerts'), where('read', '==', false));
  return onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))));
}

export async function markAlertRead(businessId: string, id: string) {
  if (isDemo()) return demo.markAlertRead(id);
  await updateDoc(doc(db, 'businesses', businessId, 'alerts', id), { read: true });
}

// ---------- Computadoras con MultiChat Pro ----------

const LINK_MINUTES = 15;

/**
 * Crea un código de 8 caracteres que sirve 15 minutos para conectar computadoras con MultiChat Pro.
 * En ese tiempo se pueden conectar varias PCs con el mismo código.
 */
export async function createLinkCode(businessId: string): Promise<{ code: string; expiresAt: Date }> {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  const expiresAt = new Date(Date.now() + LINK_MINUTES * 60_000);
  if (isDemo()) return { code: 'DEMO2024', expiresAt };
  await setDoc(doc(db, 'links', code), { businessId, expiresAt: Timestamp.fromDate(expiresAt), createdAt: serverTimestamp() });
  return { code, expiresAt };
}

export function watchDevices(businessId: string, cb: (d: LinkedDevice[]) => void) {
  if (isDemo()) return demo.watchDevices(cb);
  return onSnapshot(collection(db, 'businesses', businessId, 'devices'), (s) =>
    cb(s.docs.map((d) => ({ id: d.id, ...d.data() }) as LinkedDevice)));
}

/** Desconecta una computadora: pierde el acceso a los pagos al instante. */
export async function removeDevice(businessId: string, id: string) {
  if (isDemo()) return demo.removeDevice(id);
  await deleteDoc(doc(db, 'businesses', businessId, 'devices', id));
}

// ---------- Escrituras ----------

export async function updateBusiness(id: string, data: Partial<Omit<Business, 'id'>>) {
  if (isDemo()) return demo.updateBusiness(data);
  await updateDoc(doc(db, 'businesses', id), data);
}

export async function addExpected(businessId: string, amount: number, note: string, profile: Profile) {
  if (isDemo()) return demo.addExpected(amount, note, profile);
  await addDoc(collection(db, 'businesses', businessId, 'expected'), {
    amount, note: note.trim(), createdBy: profile.uid, createdByName: profile.name,
    status: 'pending', matchedPaymentId: null, createdAt: serverTimestamp(),
  });
}

export async function cancelExpected(businessId: string, id: string) {
  if (isDemo()) return demo.cancelExpected(id);
  await updateDoc(doc(db, 'businesses', businessId, 'expected', id), { status: 'cancelled' });
}

/**
 * Guarda un pago capturado. Es idempotente (el id viene de la notificación),
 * así que reintentar desde la cola nunca duplica pagos.
 */
export async function savePayment(businessId: string, n: CapturedNotification): Promise<boolean> {
  if (isDemo()) return demo.savePayment(n);
  const parsed = parsePaymentNotification(n.title, n.text);
  if (!parsed) return false;
  const id = n.id.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 140);
  const ref = doc(db, 'businesses', businessId, 'payments', id);
  const created = await runTransaction(db, async (tx) => {
    if ((await tx.get(ref)).exists()) return false;
    tx.set(ref, {
      wallet: n.wallet,
      packageName: n.packageName,
      amount: parsed.amount,
      payer: parsed.payer,
      securityCode: parsed.securityCode,
      rawText: `${n.title} — ${n.text}`.slice(0, 500),
      receivedAt: Timestamp.fromMillis(n.postTime),
      createdAt: serverTimestamp(),
      expectedId: null,
      test: n.test === true,
    });
    return true;
  });
  if (created && !n.test) await matchExpected(businessId, id, parsed.amount).catch(() => {});
  return created;
}

/** Cruza el pago con el "pago esperado" pendiente más antiguo del mismo monto. */
async function matchExpected(businessId: string, paymentId: string, amount: number) {
  const since = new Date(Date.now() - 6 * 3600_000);
  const q = query(
    collection(db, 'businesses', businessId, 'expected'),
    where('status', '==', 'pending'),
    where('amount', '==', amount),
    where('createdAt', '>=', Timestamp.fromDate(since)),
    orderBy('createdAt', 'asc'),
    limit(1),
  );
  const snap = await getDocs(q);
  if (snap.empty) return;
  const expRef = snap.docs[0].ref;
  await runTransaction(db, async (tx) => {
    const e = await tx.get(expRef);
    if (e.data()?.status !== 'pending') return;
    tx.update(expRef, { status: 'matched', matchedPaymentId: paymentId });
    tx.update(doc(db, 'businesses', businessId, 'payments', paymentId), { expectedId: expRef.id });
  });
}

/** Sube los pagos que quedaron en la cola nativa (si Android bloqueó la tarea en segundo plano). */
export async function flushPending(businessId: string, items: CapturedNotification[]) {
  for (const n of items) {
    try {
      await savePayment(businessId, n);
    } catch {
      // Se reintentará en la siguiente notificación o apertura de la app.
    }
  }
}
