import { Alert, Platform } from 'react-native';

/** Alert.alert no hace nada en el navegador: allí se usa window.alert. */
export function showAlert(title: string, message?: string) {
  if (Platform.OS === 'web') window.alert(message ? `${title}\n\n${message}` : title);
  else Alert.alert(title, message);
}
