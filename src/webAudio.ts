import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

/**
 * En el navegador (sobre todo Safari en iPhone) la voz solo funciona después de que la persona
 * toca algo en la página. Este módulo guarda si ya se "desbloqueó" y mantiene la pantalla encendida.
 */
let unlocked = Platform.OS !== 'web';
const listeners = new Set<() => void>();
let wakeLock: { release(): Promise<void> } | null = null;

export const isAudioUnlocked = () => unlocked;

export function onAudioUnlockChange(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

async function keepScreenOn() {
  try {
    const nav = navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } };
    wakeLock = (await nav.wakeLock?.request('screen')) ?? null;
  } catch {
    // Wake Lock no disponible: la persona debe evitar que la pantalla se apague.
  }
}

/** Llamar desde un toque del usuario. */
export function unlockAudio() {
  Speech.speak('Sonido activado. Te avisaré cada pago.', { language: 'es-PE' });
  unlocked = true;
  listeners.forEach((l) => l());
  if (Platform.OS === 'web') {
    keepScreenOn();
    // El navegador libera el bloqueo al cambiar de pestaña: pedirlo de nuevo al volver.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && unlocked) keepScreenOn();
    });
  }
}
