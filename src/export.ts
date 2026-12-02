import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { formatSoles } from './parser';
import type { Payment } from './types';

const fmt = (p: Payment) => p.receivedAt.toDate().toLocaleString('es-PE');
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** CSV con BOM y separador ";" para que Excel en español lo abra con columnas y tildes correctas. */
export async function exportExcel(payments: Payment[], label: string) {
  const rows = [['Fecha', 'Billetera', 'Cliente', 'Monto', 'Cód. seguridad']];
  for (const p of payments) {
    rows.push([fmt(p), p.wallet, p.payer ?? '', p.amount.toFixed(2), p.securityCode ?? '']);
  }
  const csv = '﻿' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(';')).join('\r\n');
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `pagos-${label}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return;
  }
  const uri = `${FileSystem.cacheDirectory}pagos-${label}.csv`;
  await FileSystem.writeAsStringAsync(uri, csv, { encoding: FileSystem.EncodingType.UTF8 });
  await Sharing.shareAsync(uri, { mimeType: 'text/csv', dialogTitle: 'Exportar pagos', UTI: 'public.comma-separated-values-text' });
}

export async function exportPdf(payments: Payment[], label: string, businessName: string) {
  const total = payments.reduce((s, p) => s + p.amount, 0);
  const rows = payments
    .map((p) => `<tr><td>${esc(fmt(p))}</td><td>${esc(p.wallet)}</td><td>${esc(p.payer ?? '')}</td><td style="text-align:right">${formatSoles(p.amount)}</td></tr>`)
    .join('');
  const html = `<html><head><meta charset="utf-8"><style>
    body{font-family:Helvetica,Arial;padding:24px;color:#1E1B2E} h1{color:#6C2BD9;margin:0}
    table{width:100%;border-collapse:collapse;margin-top:16px;font-size:12px} td,th{border-bottom:1px solid #ddd;padding:6px;text-align:left}
  </style></head><body>
    <h1>${esc(businessName)}</h1><p>Reporte de pagos: ${esc(label)}</p>
    <p><b>${payments.length}</b> pagos · Total <b>${formatSoles(total)}</b></p>
    <table><tr><th>Fecha</th><th>Billetera</th><th>Cliente</th><th style="text-align:right">Monto</th></tr>${rows}</table>
  </body></html>`;
  // En el navegador se abre el diálogo de impresión, donde se elige "Guardar como PDF".
  if (Platform.OS === 'web') return Print.printAsync({ html });
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}
