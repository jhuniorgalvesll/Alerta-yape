import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

/** Notificación de pago capturada por el servicio nativo (solo Android). */
export type CapturedNotification = {
  id: string;
  packageName: string;
  wallet: string;
  title: string;
  text: string;
  postTime: number;
  /** Notificación generada por el botón "Probar alerta". */
  test?: boolean;
};

type NativeModule = {
  hasPermission(): boolean;
  openPermissionSettings(): void;
  openAppDetails(): void;
  isIgnoringBatteryOptimizations(): boolean;
  requestIgnoreBatteryOptimizations(): void;
  postTestNotification(amount: number): boolean;
  configure(enabled: boolean, speak: boolean, watched: Record<string, string>): void;
  drainPending(): string;
  getCandidateApps(): string[];
  addListener(event: 'onPayment', cb: (e: { payload: string }) => void): { remove(): void };
};

const native = Platform.OS === 'android'
  ? requireOptionalNativeModule<NativeModule>('PaymentListener')
  : null;

/** true solo en Android con la app compilada (no en Expo Go ni iOS). */
export const isSupported = native != null;

export function hasPermission(): boolean {
  return native?.hasPermission() ?? false;
}

export function openPermissionSettings(): void {
  native?.openPermissionSettings();
}

/** Android 13+ con APK instalado fuera de Play Store: aquí se toca ⋮ > "Permitir ajustes restringidos". */
export function openAppDetails(): void {
  native?.openAppDetails();
}

export function isIgnoringBatteryOptimizations(): boolean {
  return native?.isIgnoringBatteryOptimizations() ?? true;
}

export function requestIgnoreBatteryOptimizations(): void {
  native?.requestIgnoreBatteryOptimizations();
}

/** Publica una notificación con formato de Yape que recorre todo el camino de un pago real. */
export function postTestNotification(amount: number): boolean {
  return native?.postTestNotification(amount) ?? false;
}

export function configure(enabled: boolean, speak: boolean, watched: Record<string, string>): void {
  native?.configure(enabled, speak, watched);
}

/** Pagos capturados que aún no se subieron (p. ej. si Android bloqueó la tarea en segundo plano). */
export function drainPending(): CapturedNotification[] {
  if (!native) return [];
  try {
    return JSON.parse(native.drainPending());
  } catch {
    return [];
  }
}

export function getCandidateApps(): string[] {
  return native?.getCandidateApps() ?? [];
}

export function addPaymentListener(cb: (n: CapturedNotification) => void): () => void {
  if (!native) return () => {};
  const sub = native.addListener('onPayment', (e) => cb(JSON.parse(e.payload)));
  return () => sub.remove();
}

