import type { Timestamp } from 'firebase/firestore';

export type Role = 'owner' | 'cashier';

export type Profile = {
  uid: string;
  name: string;
  email: string;
  role: Role;
  businessId: string;
  /** Cajeros: puede ver el total del día. */
  canSeeTotals?: boolean;
  /** Cajeros: cuántos días de historial puede ver. */
  historyDays?: number;
  pushTokens?: string[];
  deviceId?: string;
};

export type Business = {
  id: string;
  name: string;
  ownerUid: string;
  joinCode: string;
  enabledWallets: string[];
  customApps: Record<string, string>;
  cashierCanSeeTotals: boolean;
  cashierHistoryDays: number;
};

export type Payment = {
  id: string;
  wallet: string;
  amount: number;
  payer: string | null;
  securityCode: string | null;
  rawText: string;
  receivedAt: Timestamp;
  createdAt: Timestamp;
  expectedId?: string | null;
  /** Generado con "Probar alerta": no suma en totales ni reportes. */
  test?: boolean;
};

export type ExpectedPayment = {
  id: string;
  amount: number;
  note: string;
  createdBy: string;
  createdByName: string;
  status: 'pending' | 'matched' | 'cancelled';
  matchedPaymentId?: string | null;
  createdAt: Timestamp;
};
