import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { isAudioUnlocked, onAudioUnlockChange, unlockAudio } from '../../src/webAudio';
import * as Listener from '../../modules/payment-listener';
import { router } from 'expo-router';
import { PaymentItem } from '../../src/PaymentItem';
import { formatSoles } from '../../src/parser';
import { useSession } from '../../src/session';
import { Card, colors, Row, styles } from '../../src/ui';
import { useTodayPayments } from '../../src/useTodayPayments';
import { stopDemo } from '../../src/demo';

export default function Today() {
  const { business, profile, isOwner, prefs, setPrefs, demo } = useSession();
  const payments = useTodayPayments();
  const [audioOn, setAudioOn] = useState(isAudioUnlocked());
  useEffect(() => onAudioUnlockChange(() => setAudioOn(isAudioUnlocked())), []);
  const real = (payments ?? []).filter((p) => !p.test);
  const total = real.reduce((s, p) => s + p.amount, 0);
  const canSeeTotals = isOwner || business?.cashierCanSeeTotals !== false;
  const hidden = prefs.hideBalance;
  const listenerMissing = isOwner && Listener.isSupported && !Listener.hasPermission();
  const batteryRestricted = isOwner && Listener.isSupported && !listenerMissing && !Listener.isIgnoringBatteryOptimizations();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {demo && (
        <Card style={{ backgroundColor: '#EEF6FF' }}>
          <Text style={[styles.text, { fontWeight: '700' }]}>👀 Modo demostración</Text>
          <Text style={styles.muted}>
            Son datos de ejemplo: cada 20 segundos llega un pago simulado. Recorre las pestañas para ver todo lo que hace la app.
          </Text>
          <Pressable onPress={stopDemo}><Text style={{ color: colors.primary, fontWeight: '700', marginTop: 8 }}>Salir de la demostración</Text></Pressable>
        </Card>
      )}
      <Text style={styles.muted}>{business?.name} · {profile?.role === 'owner' ? 'Dueño' : 'Cajero'}</Text>

      {!audioOn && prefs.speakAloud && (
        <Pressable onPress={unlockAudio}>
          <Card style={{ backgroundColor: colors.accent, marginTop: 10 }}>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>🔊 Toca aquí para activar el sonido</Text>
            <Text style={{ color: '#E6FFF8' }}>
              El navegador necesita tu permiso para leer los pagos en voz alta. Deja esta pestaña abierta y la pantalla encendida.
            </Text>
          </Card>
        </Pressable>
      )}
      {Platform.OS === 'web' && audioOn && (
        <Text style={[styles.muted, { marginTop: 8 }]}>🟢 Escuchando pagos. No cierres esta pestaña.</Text>
      )}
      {listenerMissing && (
        <Pressable onPress={() => Listener.openPermissionSettings()}>
          <Card style={{ backgroundColor: '#FFF4E5', marginTop: 10 }}>
            <Text style={[styles.text, { fontWeight: '700' }]}>⚠️ Falta un permiso</Text>
            <Text style={styles.muted}>Toca aquí y activa “AlertaPago” en Acceso a notificaciones para detectar tus pagos.</Text>
          </Card>
        </Pressable>
      )}
      {batteryRestricted && (
        <Pressable onPress={() => Listener.requestIgnoreBatteryOptimizations()}>
          <Card style={{ backgroundColor: '#FFF4E5', marginTop: 10 }}>
            <Text style={[styles.text, { fontWeight: '700' }]}>🔋 Evita perder alertas</Text>
            <Text style={styles.muted}>Toca aquí y elige “Permitir” para que Android no detenga AlertaPago en segundo plano.</Text>
          </Card>
        </Pressable>
      )}
      {isOwner && !Listener.isSupported && (
        <Card style={{ backgroundColor: '#EEF6FF', marginTop: 10 }}>
          <Text style={styles.muted}>
            Este celular no puede leer notificaciones de pago (iPhone o Expo Go). Instala la app compilada en el Android donde
            llegan tus Yape/Plin; aquí verás y escucharás los pagos igual que un cajero.
          </Text>
        </Card>
      )}

      {canSeeTotals && (
        <Card style={{ backgroundColor: colors.primary, marginTop: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: '#E9DDFF', fontSize: 14 }}>Recibido hoy</Text>
            <Pressable onPress={() => setPrefs({ hideBalance: !hidden })} hitSlop={12}>
              <Text style={{ color: '#fff', fontSize: 18 }}>{hidden ? '🙈' : '👁️'}</Text>
            </Pressable>
          </Row>
          <Text style={{ color: '#fff', fontSize: 34, fontWeight: '800', marginTop: 6 }}>
            {hidden ? 'S/ ••••' : formatSoles(total)}
          </Text>
          <Text style={{ color: '#E9DDFF', marginTop: 4 }}>{real.length} pagos</Text>
        </Card>
      )}

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
          <Text style={styles.h2}>Últimos pagos</Text>
          <Pressable onPress={() => router.push('/(app)/history')}><Text style={{ color: colors.primary }}>Ver todo</Text></Pressable>
        </Row>
        {payments === null && <Text style={styles.muted}>Cargando…</Text>}
        {payments?.length === 0 && (
          <View style={{ paddingVertical: 20, alignItems: 'center' }}>
            <Text style={{ fontSize: 36 }}>👂</Text>
            <Text style={[styles.muted, { textAlign: 'center', marginTop: 8 }]}>
              Esperando pagos. Cuando llegue un Yape o Plin lo escucharás aquí.
            </Text>
          </View>
        )}
        {payments?.slice(0, 30).map((p) => <PaymentItem key={p.id} p={p} hidden={hidden && canSeeTotals} />)}
      </Card>
    </ScrollView>
  );
}
