import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { showAlert } from '../../src/alert';
import { watchPayments } from '../../src/data';
import { exportExcel, exportPdf } from '../../src/export';
import { formatSoles } from '../../src/parser';
import { PaymentItem } from '../../src/PaymentItem';
import { useSession } from '../../src/session';
import type { Payment } from '../../src/types';
import { Button, Card, colors, Row, styles } from '../../src/ui';
import { startOfToday } from '../../src/useTodayPayments';

const RANGES = [
  { id: 'today', label: 'Hoy', days: 0 },
  { id: 'yesterday', label: 'Ayer', days: 1 },
  { id: 'week', label: '7 días', days: 7 },
  { id: 'month', label: '30 días', days: 30 },
] as const;

export default function History() {
  const { profile, business, isOwner, prefs } = useSession();
  const maxDays = isOwner ? 365 : business?.cashierHistoryDays ?? 1;
  const ranges = RANGES.filter((r) => r.days <= maxDays);
  const [range, setRange] = useState<(typeof RANGES)[number]['id']>('today');
  const [payments, setPayments] = useState<Payment[]>([]);
  const [wallet, setWallet] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    const r = RANGES.find((x) => x.id === range)!;
    const from = startOfToday();
    from.setDate(from.getDate() - r.days);
    const to = r.id === 'yesterday' ? startOfToday() : undefined;
    return watchPayments(profile.businessId, from, setPayments, to);
  }, [profile?.businessId, range]);

  const wallets = useMemo(() => [...new Set(payments.filter((p) => !p.test).map((p) => p.wallet))], [payments]);
  const real = useMemo(() => payments.filter((p) => !p.test), [payments]);
  const shown = wallet ? real.filter((p) => p.wallet === wallet) : real;
  const total = shown.reduce((s, p) => s + p.amount, 0);
  const canSeeTotals = isOwner || business?.cashierCanSeeTotals !== false;
  const hidden = prefs.hideBalance && canSeeTotals;
  const label = `${RANGES.find((x) => x.id === range)!.label}`.replace(/\s/g, '');

  const run = (fn: () => Promise<void>) => fn().catch((e) => showAlert('No se pudo exportar', String(e?.message ?? e)));

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Row style={{ flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {ranges.map((r) => <Chip key={r.id} label={r.label} active={range === r.id} onPress={() => setRange(r.id)} />)}
      </Row>
      {wallets.length > 1 && (
        <Row style={{ flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <Chip label="Todas" active={!wallet} onPress={() => setWallet(null)} />
          {wallets.map((w) => <Chip key={w} label={w} active={wallet === w} onPress={() => setWallet(w)} />)}
        </Row>
      )}
      {canSeeTotals && (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={styles.muted}>{shown.length} pagos</Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{hidden ? 'S/ ••••' : formatSoles(total)}</Text>
          </Row>
          {!hidden && shown.length > 0 && <Text style={styles.muted}>Promedio {formatSoles(total / shown.length)}</Text>}
        </Card>
      )}
      {isOwner && shown.length > 0 && (
        <Row style={{ gap: 10, marginBottom: 12 }}>
          <Button title="Excel" variant="secondary" style={{ flex: 1 }} onPress={() => run(() => exportExcel(shown, label))} />
          <Button title="PDF" variant="secondary" style={{ flex: 1 }} onPress={() => run(() => exportPdf(shown, label, business?.name ?? ''))} />
        </Row>
      )}
      <Card>
        {shown.length === 0 ? <Text style={styles.muted}>Sin pagos en este periodo.</Text>
          : shown.map((p) => <PaymentItem key={p.id} p={p} hidden={hidden} />)}
      </Card>
    </ScrollView>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: active ? colors.primary : colors.card, borderWidth: 1, borderColor: active ? colors.primary : colors.border }}
    >
      <Text style={{ color: active ? '#fff' : colors.text, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}
