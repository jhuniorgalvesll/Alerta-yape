import { auth } from './firebase';
import { cachedBusinessId, savePayment } from './data';
import type { CapturedNotification } from '../modules/payment-listener';

/**
 * Se ejecuta en Android cuando llega la notificación de un pago, incluso con la app cerrada.
 * La registra index.ts con AppRegistry.registerHeadlessTask('PaymentCaptured', ...).
 */
export async function paymentHeadlessTask(data: { payload: string }) {
  const n: CapturedNotification = JSON.parse(data.payload);
  await auth.authStateReady();
  if (!auth.currentUser) return;
  const businessId = await cachedBusinessId();
  if (!businessId) return;
  await savePayment(businessId, n);
}
