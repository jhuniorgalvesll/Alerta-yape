import React from 'react';
import { Text, View } from 'react-native';
import { formatSoles } from './parser';
import type { Payment } from './types';
import { colors, Row, styles } from './ui';

const WALLET_COLORS: Record<string, string> = { Yape: '#742284', Plin: '#00B4C5' };

export function PaymentItem({ p, hidden }: { p: Payment; hidden?: boolean }) {
  const when = p.receivedAt?.toDate?.() ?? new Date();
  const color = WALLET_COLORS[p.wallet] ?? colors.primary;
  return (
    <Row style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border, opacity: p.test ? 0.6 : 1 }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: color, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
        <Text style={{ color: '#fff', fontWeight: '800' }}>{p.wallet.slice(0, 1)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.text} numberOfLines={1}>{p.payer ?? p.wallet}</Text>
        <Text style={styles.muted}>
          {p.wallet} · {when.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
          {p.securityCode ? ` · cód. ${p.securityCode}` : ''}
          {p.expectedId ? ' · ✓ esperado' : ''}
          {p.test ? ' · PRUEBA' : ''}
          {p.source === 'multichat' ? ` · 💻 ${p.pc ?? 'PC'}` : ''}
        </Text>
      </View>
      <Text style={{ fontSize: 17, fontWeight: '800', color: colors.accent }}>
        {hidden ? 'S/ •••' : formatSoles(p.amount)}
      </Text>
    </Row>
  );
}
