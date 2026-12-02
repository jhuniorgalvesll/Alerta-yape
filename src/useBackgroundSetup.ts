import { useEffect } from 'react';
import { AppState } from 'react-native';
import * as Listener from '../modules/payment-listener';
import { flushPending, registerDevice, savePayment } from './data';
import { deviceId, registerForPush } from './notifications';
import { useSession } from './session';
import { watchedPackages } from './wallets';

/**
 * Efectos que corren mientras hay sesión:
 *  - registra el token push y el dispositivo,
 *  - en el celular Android del dueño configura el servicio nativo que lee notificaciones
 *    y sube cualquier pago que haya quedado en la cola.
 */
export function useBackgroundSetup() {
  const { profile, business, isOwner, prefs } = useSession();

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const token = await registerForPush();
      await registerDevice(profile, await deviceId(), token).catch(() => {});
    })();
    // Solo al iniciar sesión / cambiar de usuario.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.uid]);

  useEffect(() => {
    if (!Listener.isSupported) return;
    if (!isOwner || !business) {
      Listener.configure(false, false, {});
      return;
    }
    Listener.configure(true, prefs.speakAloud, watchedPackages(business.enabledWallets ?? [], business.customApps ?? {}));
  }, [isOwner, business, prefs.speakAloud]);

  useEffect(() => {
    if (!Listener.isSupported || !isOwner || !business) return;
    const flush = () => flushPending(business.id, Listener.drainPending());
    flush();
    const appSub = AppState.addEventListener('change', (s) => s === 'active' && flush());
    const removePayment = Listener.addPaymentListener((n) => {
      savePayment(business.id, n).catch(() => {});
    });
    return () => {
      appSub.remove();
      removePayment();
    };
  }, [isOwner, business?.id]);
}
