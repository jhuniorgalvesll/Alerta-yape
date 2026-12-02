import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatSoles, parsePaymentNotification, speechText } from '../src/parser.ts';

test('Yape recibido', () => {
  const r = parsePaymentNotification('Confirmación de Pago', 'Yape! Juan Pérez te envió un pago por S/ 50. El cód. de seguridad es: 427');
  assert.deepEqual(r, { amount: 50, payer: 'Juan Pérez', securityCode: '427' });
});

test('Plin recibido con decimales y nombre al final', () => {
  const r = parsePaymentNotification('Plin', 'Recibiste un Plin de S/ 20.50 de MARIA LOPEZ.');
  assert.equal(r?.amount, 20.5);
  assert.equal(r?.payer, 'MARIA LOPEZ');
});

test('montos con miles', () => {
  const r = parsePaymentNotification('Pago recibido', 'Carlos R. te yapeó S/ 1,250.00');
  assert.equal(r?.amount, 1250);
  assert.equal(r?.payer, 'Carlos R.');
});

test('ignora pagos enviados y publicidad', () => {
  assert.equal(parsePaymentNotification('Yape', 'Yapeaste S/ 30 a Rosa'), null);
  assert.equal(parsePaymentNotification('Promo', 'Gana S/ 100 en el sorteo de Yape'), null);
});

test('sin monto no es pago', () => {
  assert.equal(parsePaymentNotification('Yape', 'Actualiza tu app'), null);
});

test('texto hablado', () => {
  assert.equal(speechText('Yape', 50), 'Yape recibido, 50 soles');
  assert.equal(speechText('Plin', 1.5, 'Ana'), 'Plin recibido, 1 sol con 50 céntimos, de Ana');
  assert.equal(formatSoles(1250), 'S/ 1,250.00');
});
