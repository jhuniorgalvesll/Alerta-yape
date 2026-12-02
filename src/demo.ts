/**
 * Modo demostración: un "servidor" en memoria con datos de ejemplo para recorrer toda la app
 * sin Firebase. Cada ~20 s llega un pago simulado (y se anuncia en voz alta).
 * En el Android del dueño también registra las notificaciones reales de Yape/Plin mientras la app está abierta.
 */
import { Timestamp } from 'firebase/firestore';
import type { CapturedNotification } from '../modules/payment-listener';
import { parsePaymentNotification } from './parser';
import { DEFAULT_ENABLED } from './wallets';
import type { Business, ExpectedPayment, LinkedDevice, Payment, Profile } from './types';

type Alert = { id: string; name: string; createdAt: Timestamp };

const NAMES = ['Rosa Díaz', 'Pedro Castillo', 'Luisa Fernández', 'Carlos Ramos', 'Ana Medina', 'Jorge Quispe', 'María Torres', 'Luis Huamán'];
const AMOUNTS = [3, 5, 7.5, 10, 12.5, 15, 18, 20, 25, 30, 42.9, 50];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const short = (n: string) => n.replace(/ (\S)\S*$/, ' $1.');

let active = false;
let profile: Profile;
let business: Business;
let payments: Payment[] = [];
let expected: ExpectedPayment[] = [];
let cashiers: Profile[] = [];
let alerts: Alert[] = [];
let devices: LinkedDevice[] = [];
let timer: ReturnType<typeof setInterval> | null = null;
let seq = 0;

type Listener = () => void;
const listeners = new Set<Listener>();
const stateListeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());
function subscribe(fn: Listener) {
  listeners.add(fn);
  fn();
  return () => {
    listeners.delete(fn);
  };
}

export const isDemo = () => active;
export const demoProfile = () => profile;

export function onDemoChange(fn: Listener) {
  stateListeners.add(fn);
  return () => {
    stateListeners.delete(fn);
  };
}

function makePayment(minutesAgo: number, wallet = Math.random() < 0.7 ? 'Yape' : 'Plin', amount = pick(AMOUNTS), payer: string | null = short(pick(NAMES))): Payment {
  const when = Timestamp.fromMillis(Date.now() - minutesAgo * 60_000);
  return {
    id: `demo-${++seq}`, wallet, amount, payer, securityCode: String(100 + Math.floor(Math.random() * 900)),
    rawText: 'Pago de demostración', receivedAt: when, createdAt: when, expectedId: null,
  };
}

function addPayment(p: Payment) {
  const match = expected
    .filter((e) => e.status === 'pending' && e.amount === p.amount)
    .sort((a, b) => a.createdAt.toMillis() - b.createdAt.toMillis())[0];
  if (match) {
    match.status = 'matched';
    match.matchedPaymentId = p.id;
    p.expectedId = match.id;
  }
  payments = [p, ...payments];
  emit();
}

export function startDemo(role: 'owner' | 'cashier' = 'owner') {
  seq = 0;
  profile = {
    uid: 'demo', name: role === 'owner' ? 'Dueño Demo' : 'Cajero Demo', email: 'demo@alertapago.pe', role, businessId: 'demo',
  };
  business = {
    id: 'demo', name: 'Bodega Demo', ownerUid: 'demo', joinCode: 'DEMO24', enabledWallets: DEFAULT_ENABLED, customApps: {},
    cashierCanSeeTotals: true, cashierHistoryDays: 7,
  };
  // Hoy: pagos de las últimas horas; además algunos días anteriores para el historial.
  const minutesToday = Math.max(30, (Date.now() - new Date().setHours(0, 0, 0, 0)) / 60_000 - 5);
  payments = Array.from({ length: 14 }, (_, i) => makePayment(Math.floor((minutesToday * (i + 1)) / 15)));
  for (let d = 1; d <= 6; d++) for (let i = 0; i < 8; i++) payments.push(makePayment(d * 1440 + i * 60));
  cashiers = [
    { uid: 'c1', name: 'Rosa (caja 1)', email: 'rosa@ejemplo.pe', role: 'cashier', businessId: 'demo' },
    { uid: 'c2', name: 'Jorge (caja 2)', email: 'jorge@ejemplo.pe', role: 'cashier', businessId: 'demo' },
  ];
  expected = [{
    id: 'e1', amount: 25, note: 'Mesa 4', createdBy: 'c1', createdByName: 'Rosa (caja 1)', status: 'pending',
    matchedPaymentId: null, createdAt: Timestamp.fromMillis(Date.now() - 60_000),
  }];
  alerts = [{ id: 'a1', name: 'Jorge (caja 2)', createdAt: Timestamp.now() }];
  devices = [{ id: 'd1', name: 'MultiChat Pro', pc: 'CAJA-PRINCIPAL', createdAt: Timestamp.now(), lastSeenAt: Timestamp.now() }];
  active = true;
  timer = setInterval(() => addPayment(makePayment(0, undefined, Math.random() < 0.25 ? 25 : undefined)), 20_000);
  stateListeners.forEach((l) => l());
}

export function stopDemo() {
  active = false;
  if (timer) clearInterval(timer);
  timer = null;
  payments = [];
  stateListeners.forEach((l) => l());
}

// ---------- Mismas operaciones que src/data.ts ----------

export const demo = {
  watchProfile: (cb: (p: Profile | null) => void) => subscribe(() => cb({ ...profile })),
  watchBusiness: (cb: (b: Business | null) => void) => subscribe(() => cb({ ...business })),
  watchPayments: (from: Date, cb: (p: Payment[]) => void, to?: Date) =>
    subscribe(() => cb(payments.filter((p) => {
      const t = p.receivedAt.toMillis();
      return t >= from.getTime() && (!to || t < to.getTime());
    }))),
  watchExpected: (cb: (p: ExpectedPayment[]) => void) => subscribe(() => cb(expected.map((e) => ({ ...e })))),
  watchCashiers: (cb: (p: Profile[]) => void) => subscribe(() => cb(cashiers)),
  watchAlerts: (cb: (a: Alert[]) => void) => subscribe(() => cb(alerts)),
  watchDevices: (cb: (d: LinkedDevice[]) => void) => subscribe(() => cb(devices)),
  removeDevice: (id: string) => {
    devices = devices.filter((d) => d.id !== id);
    emit();
  },
  markAlertRead: (id: string) => {
    alerts = alerts.filter((a) => a.id !== id);
    emit();
  },
  updateBusiness: (data: Partial<Omit<Business, 'id'>>) => {
    business = { ...business, ...data };
    emit();
  },
  addExpected: (amount: number, note: string, p: Profile) => {
    expected = [{
      id: `e${++seq}`, amount, note: note.trim(), createdBy: p.uid, createdByName: p.name, status: 'pending',
      matchedPaymentId: null, createdAt: Timestamp.now(),
    }, ...expected];
    emit();
  },
  cancelExpected: (id: string) => {
    expected = expected.map((e) => (e.id === id ? { ...e, status: 'cancelled' } : e));
    emit();
  },
  savePayment: (n: CapturedNotification) => {
    const parsed = parsePaymentNotification(n.title, n.text);
    if (!parsed || payments.some((p) => p.id === n.id)) return false;
    addPayment({ ...makePayment(0, n.wallet, parsed.amount, parsed.payer), id: n.id, securityCode: parsed.securityCode, test: n.test });
    return true;
  },
};
