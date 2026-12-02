import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useState } from 'react';
import { Alert, AppState, Platform, Pressable, ScrollView, Share, Switch, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { showAlert } from '../../src/alert';
import * as Listener from '../../modules/payment-listener';
import { logout, markAlertRead, updateBusiness, watchAlerts, watchCashiers } from '../../src/data';
import { useSession } from '../../src/session';
import type { Profile } from '../../src/types';
import { Button, Card, colors, Row, styles } from '../../src/ui';
import { WALLETS, walletLabel } from '../../src/wallets';
import { ComputersCard } from '../../src/ComputersCard';
import { APK_URL, checkForUpdate, CURRENT_BUILD } from '../../src/updates';
import { Linking } from 'react-native';

export default function Settings() {
  const { profile, business, isOwner, prefs, setPrefs } = useSession();
  const [cashiers, setCashiers] = useState<Profile[]>([]);
  const [alerts, setAlerts] = useState<{ id: string; name: string }[]>([]);
  const [hasPermission, setHasPermission] = useState(Listener.hasPermission());
  const [batteryOk, setBatteryOk] = useState(Listener.isIgnoringBatteryOptimizations());
  const [candidates, setCandidates] = useState<string[]>([]);

  useEffect(() => {
    if (!isOwner || !business) return;
    const a = watchCashiers(business.id, setCashiers);
    const b = watchAlerts(business.id, setAlerts);
    return () => { a(); b(); };
  }, [isOwner, business?.id]);

  useEffect(() => {
    const refresh = () => {
      setHasPermission(Listener.hasPermission());
      setBatteryOk(Listener.isIgnoringBatteryOptimizations());
      setCandidates(Listener.getCandidateApps());
    };
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, []);

  if (!profile || !business) return null;

  const toggleWallet = (id: string, on: boolean) => {
    const set = new Set(business.enabledWallets ?? []);
    on ? set.add(id) : set.delete(id);
    updateBusiness(business.id, { enabledWallets: [...set] });
  };

  const knownPackages = new Set([...WALLETS.flatMap((w) => w.packages), ...Object.keys(business.customApps ?? {})]);
  const newCandidates = candidates.filter((p) => !knownPackages.has(p));

  // Esta lista solo aparece en Android, donde Alert.prompt no existe: se elige el nombre con botones.
  const addCustomApp = (pkg: string) => {
    const save = (name: string) => updateBusiness(business.id, { customApps: { ...business.customApps, [pkg]: name } });
    Alert.alert('¿Qué billetera es?', pkg, [
      { text: 'Plin', onPress: () => save('Plin') },
      { text: 'Yape', onPress: () => save('Yape') },
      { text: 'Otra (BIM, Lemon…)', onPress: () => save('Pago') },
    ]);
  };

  const toggleLock = async (on: boolean) => {
    if (on) {
      const ok = (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
      if (!ok) return showAlert('No disponible', 'Configura una huella, Face ID o PIN en tu celular primero.');
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Confirma para activar el candado' });
      if (!r.success) return;
    }
    setPrefs({ biometricLock: on });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.h2}>{profile.name}</Text>
        <Text style={styles.muted}>{profile.email} · {isOwner ? 'Dueño' : 'Cajero'} de {business.name}</Text>
      </Card>

      {isOwner && alerts.length > 0 && (
        <Card style={{ backgroundColor: '#FFF4E5' }}>
          <Text style={styles.h2}>⚠️ Alertas de seguridad</Text>
          {alerts.map((a) => (
            <Row key={a.id} style={{ justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={[styles.text, { flex: 1 }]}>{a.name} entró desde otro celular.</Text>
              <Pressable onPress={() => markAlertRead(business.id, a.id)}><Text style={{ color: colors.primary }}>OK</Text></Pressable>
            </Row>
          ))}
        </Card>
      )}

      {isOwner && (
        <Card>
          <Text style={styles.h2}>Código para cajeros</Text>
          <Text style={{ fontSize: 32, fontWeight: '800', letterSpacing: 6, color: colors.primary }}>{business.joinCode}</Text>
          <Text style={styles.muted}>Tus cajeros instalan AlertaPago (iPhone o Android) y se unen con este código.</Text>
          <Button
            title="Compartir código"
            variant="secondary"
            onPress={() => {
              const message = `Únete a ${business.name} en AlertaPago con el código ${business.joinCode}`;
              if (Platform.OS === 'web') {
                navigator.clipboard?.writeText(message);
                showAlert('Copiado', message);
              } else {
                Share.share({ message });
              }
            }}
          />
        </Card>
      )}

      {isOwner && <ComputersCard businessId={business.id} />}

      {isOwner && (
        <Card>
          <Text style={styles.h2}>Detección de pagos</Text>
          {Listener.isSupported ? (
            <>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={[styles.text, { flex: 1 }]}>Acceso a notificaciones</Text>
                <Text style={{ color: hasPermission ? colors.accent : colors.danger, fontWeight: '700' }}>
                  {hasPermission ? 'Activo' : 'Desactivado'}
                </Text>
              </Row>
              {!hasPermission && (
                <>
                  <Button title="Dar permiso" onPress={() => Listener.openPermissionSettings()} />
                  <Text style={[styles.muted, { marginTop: 8 }]}>
                    ¿La opción aparece bloqueada (Android 13+ con APK)? Abre la info de la app, toca ⋮ arriba a la derecha y
                    elige “Permitir ajustes restringidos”; luego vuelve a dar el permiso.
                  </Text>
                  <Button title="Abrir info de la app" variant="secondary" onPress={() => Listener.openAppDetails()} />
                </>
              )}
              <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
                <Text style={[styles.text, { flex: 1 }]}>Sin restricción de batería</Text>
                <Text style={{ color: batteryOk ? colors.accent : colors.danger, fontWeight: '700' }}>{batteryOk ? 'Sí' : 'No'}</Text>
              </Row>
              {!batteryOk && <Button title="Quitar restricción" variant="secondary" onPress={() => Listener.requestIgnoreBatteryOptimizations()} />}
              <Text style={[styles.muted, { marginTop: 8 }]}>
                En Xiaomi, Huawei, Oppo y Samsung activa también el “Inicio automático” de AlertaPago y no la cierres desde
                apps recientes. Deja activas las notificaciones de Yape y de tu banco.
              </Text>
              <Button
                title="🔔 Probar alerta (S/ 1.50)"
                disabled={!hasPermission}
                onPress={() => {
                  if (!Listener.postTestNotification(1.5)) {
                    showAlert('Activa las notificaciones', 'Permite que AlertaPago muestre notificaciones para hacer la prueba.');
                  }
                }}
                style={{ marginTop: 12 }}
              />
              <Text style={[styles.muted, { marginTop: 6 }]}>
                Simula un Yape: debes escucharlo aquí y en los celulares de tus cajeros. Se marca como PRUEBA y no suma en tus totales.
              </Text>
            </>
          ) : (
            <Text style={styles.muted}>Solo disponible en Android con la app instalada (no en iPhone ni Expo Go).</Text>
          )}
          <Text style={[styles.label, { marginTop: 14 }]}>Billeteras</Text>
          {WALLETS.map((w) => (
            <Row key={w.id} style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
              <Text style={[styles.text, { flex: 1 }]}>{walletLabel(w)}</Text>
              <Switch value={business.enabledWallets?.includes(w.id)} onValueChange={(v) => toggleWallet(w.id, v)} trackColor={{ true: colors.primary }} />
            </Row>
          ))}
          {Object.entries(business.customApps ?? {}).map(([pkg, name]) => (
            <Row key={pkg} style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
              <Text style={[styles.text, { flex: 1 }]}>{name} <Text style={styles.muted}>({pkg})</Text></Text>
              <Pressable onPress={() => {
                const { [pkg]: _, ...rest } = business.customApps;
                updateBusiness(business.id, { customApps: rest });
              }}><Text style={{ color: colors.danger }}>Quitar</Text></Pressable>
            </Row>
          ))}
          {newCandidates.length > 0 && (
            <View style={{ marginTop: 10 }}>
              <Text style={styles.label}>Apps detectadas con montos “S/”</Text>
              {newCandidates.map((pkg) => (
                <Row key={pkg} style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
                  <Text style={[styles.muted, { flex: 1 }]}>{pkg}</Text>
                  <Pressable onPress={() => addCustomApp(pkg)}><Text style={{ color: colors.primary }}>Vigilar</Text></Pressable>
                </Row>
              ))}
            </View>
          )}
        </Card>
      )}

      {isOwner && (
        <Card>
          <Text style={styles.h2}>Cajeros ({cashiers.length})</Text>
          {cashiers.length === 0 && <Text style={styles.muted}>Aún no hay cajeros. Comparte el código de arriba.</Text>}
          {cashiers.map((c) => <Text key={c.uid} style={[styles.text, { paddingVertical: 3 }]}>• {c.name} <Text style={styles.muted}>{c.email}</Text></Text>)}
          <Row style={{ justifyContent: 'space-between', marginTop: 12 }}>
            <Text style={[styles.text, { flex: 1 }]}>Cajeros ven el total del día</Text>
            <Switch value={business.cashierCanSeeTotals} onValueChange={(v) => updateBusiness(business.id, { cashierCanSeeTotals: v })} trackColor={{ true: colors.primary }} />
          </Row>
          <Text style={[styles.text, { marginTop: 10 }]}>Historial visible para cajeros</Text>
          <Row style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
            {[0, 1, 7, 30].map((d) => (
              <Pressable
                key={d}
                onPress={() => updateBusiness(business.id, { cashierHistoryDays: d })}
                style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: business.cashierHistoryDays === d ? colors.primary : colors.bg }}
              >
                <Text style={{ color: business.cashierHistoryDays === d ? '#fff' : colors.text }}>{d === 0 ? 'Solo hoy' : d === 1 ? 'Hasta ayer' : `${d} días`}</Text>
              </Pressable>
            ))}
          </Row>
        </Card>
      )}

      <Card>
        <Text style={styles.h2}>Este celular</Text>
        <Row style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
          <Text style={[styles.text, { flex: 1 }]}>Anunciar pagos en voz alta</Text>
          <Switch value={prefs.speakAloud} onValueChange={(v) => setPrefs({ speakAloud: v })} trackColor={{ true: colors.primary }} />
        </Row>
        <Row style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
          <Text style={[styles.text, { flex: 1 }]}>Ocultar montos</Text>
          <Switch value={prefs.hideBalance} onValueChange={(v) => setPrefs({ hideBalance: v })} trackColor={{ true: colors.primary }} />
        </Row>
        {Platform.OS !== 'web' && (
          <Row style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
            <Text style={[styles.text, { flex: 1 }]}>Candado con huella / Face ID / PIN</Text>
            <Switch value={prefs.biometricLock} onValueChange={toggleLock} trackColor={{ true: colors.primary }} />
          </Row>
        )}
        <Button
          title="🔊 Probar voz"
          variant="secondary"
          onPress={() => Speech.speak('Yape recibido, 10 soles', { language: 'es-PE' })}
        />
      </Card>

      <Text style={[styles.muted, { marginVertical: 12 }]}>
        AlertaPago anuncia la notificación real que recibe el celular del negocio. Si tienes dudas sobre un pago,
        verifícalo siempre en tu billetera. Solo se leen notificaciones de las billeteras activas; la app nunca accede
        a tus cuentas ni contraseñas.
      </Text>
      {Platform.OS === 'android' && (
        <Card>
          <Text style={styles.h2}>Versión</Text>
          <Text style={styles.muted}>AlertaPago v{CURRENT_BUILD || 'desarrollo'}</Text>
          <Button
            title="Buscar actualizaciones"
            variant="secondary"
            onPress={async () => {
              const u = await checkForUpdate();
              if (!u) return showAlert('Estás al día', 'Tienes la última versión de AlertaPago.');
              Alert.alert('Nueva versión disponible', `Versión ${u.build}${u.notes ? `\n\n${u.notes}` : ''}`, [
                { text: 'Más tarde', style: 'cancel' },
                { text: 'Descargar', onPress: () => Linking.openURL(APK_URL) },
              ]);
            }}
          />
        </Card>
      )}
      <Button title={profile.uid === 'demo' ? 'Salir de la demostración' : 'Cerrar sesión'} variant="danger" onPress={() => logout()} />
    </ScrollView>
  );
}
