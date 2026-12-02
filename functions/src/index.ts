/**
 * Notificaciones push para los cajeros (iPhone y Android) cuando llega un pago,
 * y para el dueño cuando un cajero entra desde otro celular.
 * Usa el servicio de push de Expo, que entrega a APNs (iOS) y FCM (Android).
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { logger } from 'firebase-functions';

initializeApp();
const db = getFirestore();

type PushMessage = { to: string; title: string; body: string; sound: 'default'; channelId: string; priority: 'high'; data?: object };

async function sendPush(tokens: string[], title: string, body: string, data?: object) {
  const unique = [...new Set(tokens)].filter((t) => t.startsWith('ExponentPushToken'));
  for (let i = 0; i < unique.length; i += 100) {
    const messages: PushMessage[] = unique.slice(i, i + 100).map((to) => ({
      to, title, body, sound: 'default', channelId: 'pagos', priority: 'high', data,
    }));
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(messages),
    });
    if (!res.ok) logger.warn('Expo push falló', res.status, await res.text());
  }
}

const soles = (n: number) => `S/ ${n.toFixed(2)}`;

export const onPaymentCreated = onDocumentCreated('businesses/{bid}/payments/{pid}', async (event) => {
  const p = event.data?.data();
  if (!p) return;
  const users = await db.collection('users').where('businessId', '==', event.params.bid).get();
  const tokens = users.docs.flatMap((d) => (d.data().pushTokens as string[] | undefined) ?? []);
  await sendPush(
    tokens,
    `${p.test ? '[Prueba] ' : ''}${p.wallet} recibido: ${soles(p.amount)}`,
    p.payer ? `De ${p.payer}` : 'Nuevo pago recibido',
    { paymentId: event.params.pid },
  );
});

export const onSecurityAlert = onDocumentCreated('businesses/{bid}/alerts/{aid}', async (event) => {
  const a = event.data?.data();
  if (!a) return;
  const business = await db.doc(`businesses/${event.params.bid}`).get();
  const owner = await db.doc(`users/${business.data()?.ownerUid}`).get();
  await sendPush(owner.data()?.pushTokens ?? [], 'Alerta de seguridad', `${a.name} inició sesión desde otro celular.`);
});
