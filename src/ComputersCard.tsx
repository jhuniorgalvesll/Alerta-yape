import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { showAlert } from './alert';
import { createLinkCode, removeDevice, watchDevices } from './data';
import type { LinkedDevice } from './types';
import { Button, Card, colors, Row, styles } from './ui';

const ONLINE_MS = 3 * 60_000;

/**
 * Ajustes del dueño: conectar computadoras con MultiChat Pro.
 * Los pagos que detecta este celular aparecen solos en todas las PCs conectadas, y los que MultiChat detecta
 * por Enlace Móvil (iPhone) llegan a este celular y a los cajeros.
 */
export function ComputersCard({ businessId }: { businessId: string }) {
  const [devices, setDevices] = useState<LinkedDevice[]>([]);
  const [link, setLink] = useState<{ code: string; expiresAt: Date } | null>(null);
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(false);

  useEffect(() => watchDevices(businessId, setDevices), [businessId]);
  useEffect(() => {
    if (!link) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [link]);

  const remaining = link ? Math.max(0, Math.round((link.expiresAt.getTime() - now) / 1000)) : 0;
  useEffect(() => {
    if (link && remaining === 0) setLink(null);
  }, [link, remaining]);

  const newCode = async () => {
    setLoading(true);
    try {
      setLink(await createLinkCode(businessId));
      setNow(Date.now());
    } catch (e) {
      showAlert('No se pudo crear el código', String((e as Error)?.message ?? e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <Text style={styles.h2}>💻 Computadoras (MultiChat Pro)</Text>
      <Text style={styles.muted}>
        Cada Yape o Plin que detecte este celular aparece al instante en todas las computadoras conectadas, con voz y en el
        panel de pagos de MultiChat Pro.
      </Text>

      {link ? (
        <View style={{ backgroundColor: colors.bg, borderRadius: 14, padding: 14, marginTop: 12, alignItems: 'center' }}>
          <Text style={styles.label}>Código para conectar</Text>
          <Text selectable style={{ fontSize: 34, fontWeight: '800', letterSpacing: 5, color: colors.primary }}>{link.code}</Text>
          <Text style={styles.muted}>
            Vence en {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')} · sirve para varias computadoras
          </Text>
          <Text style={[styles.text, { marginTop: 10, textAlign: 'center' }]}>
            En cada computadora abre MultiChat Pro → ⚙ → Pagos → “📲 Conectar con AlertaPago” y escribe este código.
          </Text>
        </View>
      ) : (
        <Button title="➕ Conectar una computadora" onPress={newCode} loading={loading} style={{ marginTop: 12 }} />
      )}

      {devices.length > 0 && (
        <View style={{ marginTop: 14 }}>
          <Text style={styles.label}>Conectadas ({devices.length})</Text>
          {devices.map((d) => {
            const online = d.lastSeenAt && Date.now() - d.lastSeenAt.toMillis() < ONLINE_MS;
            return (
              <Row key={d.id} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <Text style={{ marginRight: 8 }}>{online ? '🟢' : '⚪'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.text}>{d.pc || d.name}</Text>
                  <Text style={styles.muted}>
                    {online ? 'En línea' : d.lastSeenAt ? `Última vez ${d.lastSeenAt.toDate().toLocaleString('es-PE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : 'Sin conectarse aún'}
                  </Text>
                </View>
                <Pressable onPress={() => removeDevice(businessId, d.id)} hitSlop={10}>
                  <Text style={{ color: colors.danger }}>Quitar</Text>
                </Pressable>
              </Row>
            );
          })}
        </View>
      )}
    </Card>
  );
}
