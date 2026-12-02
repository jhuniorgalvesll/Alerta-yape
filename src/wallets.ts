/**
 * Billeteras soportadas y el paquete Android de la app que muestra su notificación
 * (paquetes verificados en Google Play, dic. 2026). Plin no tiene app propia: avisa la app del banco.
 * Si tu billetera no aparece, abre Ajustes > "Apps detectadas": el servicio registra
 * cualquier app que muestre un monto "S/" para que la agregues con un toque.
 */
export type Wallet = { id: string; name: string; label?: string; packages: string[] };

export const WALLETS: Wallet[] = [
  { id: 'yape', name: 'Yape', packages: ['com.bcp.innovacxion.yapeapp'] },
  { id: 'plin_interbank', name: 'Plin', label: 'Plin (Interbank)', packages: ['pe.com.interbank.mobilebanking'] },
  { id: 'plin_bbva', name: 'Plin', label: 'Plin (BBVA)', packages: ['com.bbva.nxt_peru'] },
  { id: 'plin_scotiabank', name: 'Plin', label: 'Plin (Scotiabank)', packages: ['pe.com.scotiabank.blpm.android.client'] },
  { id: 'plin_caja_arequipa', name: 'Plin', label: 'Plin (Caja Arequipa)', packages: ['com.cmac.cajamovilaqp'] },
  { id: 'lemon', name: 'Lemon', packages: ['com.applemoncash'] },
];

export const DEFAULT_ENABLED = WALLETS.map((w) => w.id);

export const walletLabel = (w: Wallet) => w.label ?? w.name;

/** {paquete: nombre} para el servicio nativo, a partir de las billeteras activas y apps extra. */
export function watchedPackages(enabledIds: string[], custom: Record<string, string>): Record<string, string> {
  const map: Record<string, string> = {};
  for (const w of WALLETS) if (enabledIds.includes(w.id)) for (const p of w.packages) map[p] = w.name;
  return { ...map, ...custom };
}
