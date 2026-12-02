import { Platform } from 'react-native';

/**
 * Aviso de actualización.
 * - Android (APK): cada compilación en GitHub publica version.json junto al APK en "Releases".
 *   La app compara ese número con el suyo (EXPO_PUBLIC_BUILD_NUMBER, lo pone el workflow).
 * - Web: cada publicación escribe app/version.json; si cambió, se ofrece recargar la página.
 */
const REPO = 'jhuniorgalvesll/Alerta-yape';
export const APK_URL = `https://github.com/${REPO}/releases/latest/download/AlertaPago.apk`;
const ANDROID_VERSION_URL = `https://github.com/${REPO}/releases/latest/download/version.json`;
const WEB_VERSION_URL = '/Alerta-yape/app/version.json';

export const CURRENT_BUILD = Number(process.env.EXPO_PUBLIC_BUILD_NUMBER ?? 0);
const CURRENT_WEB_VERSION = process.env.EXPO_PUBLIC_WEB_VERSION ?? '';

export type UpdateInfo = { build: number; notes: string; date?: string };

/** Devuelve la nueva versión si hay una, o null. Nunca lanza errores (sin internet = sin aviso). */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  try {
    if (Platform.OS === 'android') {
      if (!CURRENT_BUILD) return null; // compilación local de desarrollo
      const res = await fetch(`${ANDROID_VERSION_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const info = (await res.json()) as UpdateInfo;
      return Number(info.build) > CURRENT_BUILD ? info : null;
    }
    if (Platform.OS === 'web') {
      if (!CURRENT_WEB_VERSION) return null;
      const res = await fetch(`${WEB_VERSION_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const info = (await res.json()) as UpdateInfo & { version: string };
      return info.version && info.version !== CURRENT_WEB_VERSION ? info : null;
    }
  } catch {
    // Sin conexión o GitHub no respondió.
  }
  return null;
}
