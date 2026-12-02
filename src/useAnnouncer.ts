import * as Speech from 'expo-speech';
import { useEffect, useRef } from 'react';
import * as Listener from '../modules/payment-listener';
import { speechText } from './parser';
import { useSession } from './session';
import type { Payment } from './types';
import { isAudioUnlocked } from './webAudio';

/**
 * Lee en voz alta los pagos NUEVOS que llegan mientras la app está abierta.
 * En el Android del dueño no habla: allí ya lo hace el servicio nativo (también en segundo plano).
 */
export function useAnnouncer(payments: Payment[] | null) {
  const { prefs, isOwner } = useSession();
  const seen = useRef<Set<string> | null>(null);
  const nativeSpeaks = isOwner && Listener.isSupported && Listener.hasPermission();

  useEffect(() => {
    if (!payments) return;
    if (seen.current === null) {
      // Primera carga: no anunciar el historial.
      seen.current = new Set(payments.map((p) => p.id));
      return;
    }
    const fresh = payments.filter((p) => !seen.current!.has(p.id));
    fresh.forEach((p) => seen.current!.add(p.id));
    if (!prefs.speakAloud || nativeSpeaks || !isAudioUnlocked()) return;
    for (const p of fresh.reverse()) {
      Speech.speak(speechText(p.wallet, p.amount, p.payer), { language: 'es-PE', rate: 1.0 });
    }
  }, [payments, prefs.speakAloud, nativeSpeaks]);
}
