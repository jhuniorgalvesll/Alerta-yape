// Punto de entrada: registra la tarea en segundo plano de Android antes de iniciar expo-router.
import { AppRegistry } from 'react-native';
import { paymentHeadlessTask } from './src/headlessTask';

AppRegistry.registerHeadlessTask('PaymentCaptured', () => paymentHeadlessTask);

import 'expo-router/entry';
