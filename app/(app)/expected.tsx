import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { addExpected, cancelExpected, watchExpected } from '../../src/data';
import { formatSoles } from '../../src/parser';
import { useSession } from '../../src/session';
import type { ExpectedPayment } from '../../src/types';
import { Button, Card, colors, Input, Row, styles } from '../../src/ui';

const STATUS = {
  pending: { label: 'Esperando…', color: '#E17055' },
  matched: { label: '✓ Pagado', color: colors.accent },
  cancelled: { label: 'Anulado', color: colors.muted },
};

/** El cajero anota lo que va a cobrar; la app lo marca como pagado cuando llega un pago del mismo monto. */
export default function Expected() {
  const { profile } = useSession();
  const [items, setItems] = useState<ExpectedPayment[]>([]);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => (profile ? watchExpected(profile.businessId, setItems) : undefined), [profile?.businessId]);

  const value = Number(amount.replace(',', '.'));
  const add = async () => {
    if (!profile || !(value > 0)) return;
    setSaving(true);
    try {
      await addExpected(profile.businessId, Math.round(value * 100) / 100, note, profile);
      setAmount('');
      setNote('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Card>
        <Text style={styles.h2}>Nuevo cobro</Text>
        <Input label="Monto (S/)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="25.50" />
        <Input label="Detalle (opcional)" value={note} onChangeText={setNote} placeholder="Mesa 4 / Pedido de Juan" />
        <Button title="Esperar este pago" onPress={add} loading={saving} disabled={!(value > 0)} />
      </Card>
      <Text style={[styles.h2, { marginTop: 8 }]}>Hoy</Text>
      {items.length === 0 && <Text style={styles.muted}>No hay cobros pendientes.</Text>}
      {items.map((e) => (
        <Card key={e.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>{formatSoles(e.amount)}</Text>
            <Text style={{ color: STATUS[e.status].color, fontWeight: '700' }}>{STATUS[e.status].label}</Text>
          </Row>
          {!!e.note && <Text style={styles.text}>{e.note}</Text>}
          <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
            <Text style={styles.muted}>
              {e.createdByName} · {e.createdAt?.toDate().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
            </Text>
            {e.status === 'pending' && profile && (
              <Pressable onPress={() => cancelExpected(profile.businessId, e.id)} hitSlop={10}>
                <Text style={{ color: colors.danger }}>Anular</Text>
              </Pressable>
            )}
          </Row>
        </Card>
      ))}
    </ScrollView>
  );
}
