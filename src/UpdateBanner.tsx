import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Modal, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APK_URL, checkForUpdate, CURRENT_BUILD, type UpdateInfo } from './updates';
import { Button, colors, styles } from './ui';

const CHECK_EVERY_MS = 30 * 60_000;

/** Avisa cuando hay una versión nueva en GitHub y lleva a descargarla (Android) o recarga (web). */
export function UpdateBanner() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const lastCheck = useRef(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const check = async () => {
      if (Date.now() - lastCheck.current < CHECK_EVERY_MS) return;
      lastCheck.current = Date.now();
      const u = await checkForUpdate();
      if (u) {
        setUpdate(u);
        setDismissed(false);
      }
    };
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    const interval = setInterval(check, CHECK_EVERY_MS);
    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, []);

  if (!update || dismissed) return null;

  const install = () => {
    if (Platform.OS === 'web') window.location.reload();
    else Linking.openURL(APK_URL);
  };

  return (
    <>
      <Pressable
        onPress={() => (Platform.OS === 'web' ? install() : setOpen(true))}
        style={{ backgroundColor: colors.accent, paddingTop: insets.top + 8, paddingBottom: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}
      >
        <Text style={{ color: '#fff', fontWeight: '800', flex: 1 }}>
          ⬆️ Nueva versión disponible{Platform.OS === 'web' ? ': toca para actualizar' : ` (v${update.build})`}
        </Text>
        <Text style={{ color: '#fff', fontWeight: '800', textDecorationLine: 'underline' }}>
          {Platform.OS === 'web' ? 'Recargar' : 'Ver'}
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 22 + insets.bottom }}>
            <Text style={styles.title}>Actualización disponible</Text>
            <Text style={[styles.muted, { marginTop: 4 }]}>
              Tienes la versión {CURRENT_BUILD}. La nueva es la {update.build}.
            </Text>
            {!!update.notes && (
              <View style={{ backgroundColor: colors.bg, borderRadius: 12, padding: 12, marginTop: 14 }}>
                <Text style={styles.label}>Novedades</Text>
                <Text style={styles.text}>{update.notes}</Text>
              </View>
            )}
            <Text style={[styles.h2, { marginTop: 16 }]}>Cómo actualizar</Text>
            <Text style={styles.text}>1. Toca “Descargar actualización”.</Text>
            <Text style={styles.text}>2. Cuando termine, abre el archivo AlertaPago.apk.</Text>
            <Text style={styles.text}>3. Toca “Actualizar”. Tus datos y tu sesión se mantienen.</Text>
            <Button title="⬇️ Descargar actualización" onPress={install} style={{ marginTop: 18 }} />
            <Button
              title="Más tarde"
              variant="secondary"
              onPress={() => {
                setOpen(false);
                setDismissed(true);
              }}
              style={{ marginTop: 10 }}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}
