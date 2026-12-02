import * as LocalAuthentication from 'expo-local-authentication';
import { Redirect, Tabs } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Text, View } from 'react-native';
import { logout } from '../../src/data';
import { useSession } from '../../src/session';
import { Button, colors, styles } from '../../src/ui';
import { useBackgroundSetup } from '../../src/useBackgroundSetup';
import { useAnnouncer } from '../../src/useAnnouncer';
import { useTodayPayments } from '../../src/useTodayPayments';

const icon = (emoji: string) => () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;

export default function AppLayout() {
  const { ready, user, profile, prefs } = useSession();
  // ready implica que las preferencias ya se cargaron, así que el candado inicial es correcto.
  const [locked, setLocked] = useState(prefs.biometricLock);
  const lastActive = useRef(Date.now());
  useBackgroundSetup();
  useAnnouncer(useTodayPayments());

  // Candado con huella / Face ID / PIN del teléfono al abrir o volver tras 1 minuto.
  useEffect(() => {
    if (!prefs.biometricLock) {
      setLocked(false);
      return;
    }
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') lastActive.current = Date.now();
      if (s === 'active' && Date.now() - lastActive.current > 60_000) setLocked(true);
    });
    return () => sub.remove();
  }, [prefs.biometricLock]);

  const unlock = async () => {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Desbloquear AlertaPago', cancelLabel: 'Cancelar' });
    if (r.success) setLocked(false);
  };

  useEffect(() => {
    if (locked) unlock();
  }, [locked]);

  if (!ready) return <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>;
  if (!user) return <Redirect href="/(auth)/login" />;
  if (!profile) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
        <Text style={[styles.muted, { margin: 16 }]}>Preparando tu cuenta…</Text>
        <Button title="Cerrar sesión" variant="secondary" onPress={logout} />
      </View>
    );
  }
  if (locked) {
    return (
      <View style={styles.center}>
        <Text style={{ fontSize: 48 }}>🔒</Text>
        <Text style={[styles.h2, { marginTop: 12 }]}>AlertaPago está bloqueado</Text>
        <Button title="Desbloquear" onPress={unlock} style={{ paddingHorizontal: 40 }} />
      </View>
    );
  }

  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.primary, headerStyle: { backgroundColor: colors.bg }, headerShadowVisible: false }}>
      <Tabs.Screen name="today" options={{ title: 'Hoy', tabBarIcon: icon('🔔') }} />
      <Tabs.Screen name="expected" options={{ title: 'Por cobrar', tabBarIcon: icon('🧾') }} />
      <Tabs.Screen name="history" options={{ title: 'Historial', tabBarIcon: icon('📊') }} />
      <Tabs.Screen name="settings" options={{ title: 'Ajustes', tabBarIcon: icon('⚙️') }} />
    </Tabs>
  );
}
