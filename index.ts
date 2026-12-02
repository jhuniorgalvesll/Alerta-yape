// Punto de entrada: registra la tarea en segundo plano de Android y luego inicia expo-router.
import { AppRegistry, Platform } from 'react-native';
import { paymentHeadlessTask } from './src/headlessTask';

if (Platform.OS === 'android') {
  AppRegistry.registerHeadlessTask('PaymentCaptured', () => paymentHeadlessTask);
}

import 'expo-router/entry';
