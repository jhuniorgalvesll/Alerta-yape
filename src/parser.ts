/**
 * Convierte el texto de una notificación de billetera en un pago.
 * Sin dependencias: se prueba con `npm test`.
 */
export type ParsedPayment = {
  amount: number;
  payer: string | null;
  securityCode: string | null;
};

const AMOUNT = /(?:S\/\.?|PEN)\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?)/i;
// Notificaciones de pagos que TÚ hiciste o publicidad: no son ingresos.
const OUTGOING = /\b(yapeaste|plineaste|enviaste|pagaste|transferiste|realizaste|recarga|promo|gana|sorteo|cashback)\b/i;
const INCOMING = /\b(te envi[óo]|te yape(?:[óo]|aron)|recibiste|te pag[óo]|te transfiri[óo]|abono|pago recibido|has recibido|te lleg[óo]|te plin(?:earon|e[óo]))/i;

const PAYER_PATTERNS: RegExp[] = [
  // "Juan Pérez te envió un pago por S/ 50"
  /(?:^|[!.:]\s*)([A-Za-zÁÉÍÓÚÑáéíóúñ][A-Za-zÁÉÍÓÚÑáéíóúñ.' ]{1,60}?)\s+te\s+(?:envi[óo]|yape[óo]|pag[óo]|transfiri[óo]|pline[óo])/,
  // "Recibiste un Plin de S/ 20.00 de JUAN PEREZ"
  /S\/\.?\s*[\d.,]+\s+de\s+([A-Za-zÁÉÍÓÚÑáéíóúñ][A-Za-zÁÉÍÓÚÑáéíóúñ.' ]{1,60}?)(?:[.,]|\s+(?:a las|el|con|por)\b|$)/,
  // "JUAN PEREZ te ha enviado S/ 10"
  /(?:^|[!.:]\s*)([A-Za-zÁÉÍÓÚÑáéíóúñ][A-Za-zÁÉÍÓÚÑáéíóúñ.' ]{1,60}?)\s+te\s+ha\s+(?:enviado|pagado|transferido)/,
];

export function parseAmount(text: string): number | null {
  const m = AMOUNT.exec(text);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function parsePaymentNotification(title: string, text: string): ParsedPayment | null {
  const full = `${title}. ${text}`.replace(/\s+/g, ' ').trim();
  if (OUTGOING.test(full) && !INCOMING.test(full)) return null;
  const amount = parseAmount(full);
  if (amount == null) return null;

  let payer: string | null = null;
  for (const re of PAYER_PATTERNS) {
    const m = re.exec(text) ?? re.exec(full);
    if (m) {
      payer = m[1].trim().replace(/^(yape|plin)\s*/i, '').trim() || null;
      if (payer) break;
    }
  }
  const code = /c[óo]d(?:igo|\.)?\s*(?:de\s+)?seguridad\s*(?:es)?\s*:?\s*(\d{3,6})/i.exec(full);
  return { amount, payer, securityCode: code ? code[1] : null };
}

/** "S/ 1,250.50" */
export function formatSoles(n: number): string {
  return 'S/ ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Frase que se lee en voz alta: "Yape recibido, 50 soles con 50 céntimos, de Juan Pérez". */
export function speechText(wallet: string, amount: number, payer?: string | null): string {
  const soles = Math.floor(amount);
  const cents = Math.round((amount - soles) * 100);
  let s = `${wallet} recibido, ${soles} ${soles === 1 ? 'sol' : 'soles'}`;
  if (cents > 0) s += ` con ${cents} céntimos`;
  if (payer) s += `, de ${payer}`;
  return s;
}
