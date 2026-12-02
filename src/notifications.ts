import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

if (Platform.OS !== 'web') Notifications.setNotificationHandler({
  handleNotification: async () => ({
    // Con la app abierta ya se anuncia en voz alta; no duplicar con un banner.
    shouldShowBanner: false,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Pide permiso y devuelve el token de Expo Push (null en emulador o sin projectId de EAS). */
export async function registerForPush(): Promise<string | null> {
  // En la versión web no hay push: los pagos se anuncian mientras la pestaña está abierta.
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('pagos', {
      name: 'Pagos recibidos',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
    });
  }
  const { status } = await Notifications.getPermissionsAsync();
  const final = status === 'granted' ? status : (await Notifications.requestPermissionsAsync()).status;
  if (final !== 'granted') return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId || String(projectId).startsWith('REEMPLAZAR')) return null;
  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    return null;
  }
}

/** Identificador estable de esta instalación (se crea una vez y se guarda). */
export async function deviceId(): Promise<string> {
  const KEY = 'alertapago.deviceId';
  let id = await AsyncStorage.getItem(KEY);
  if (!id) {
    id = `${Device.modelName ?? 'device'}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    await AsyncStorage.setItem(KEY, id);
  }
  return id;
}
