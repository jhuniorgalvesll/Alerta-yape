/**
 * Billeteras soportadas y el paquete Android de la app que muestra su notificación.
 * Si tu billetera no aparece, abre Ajustes > "Apps detectadas": el servicio registra
 * cualquier app que muestre un monto "S/" para que la agregues con un toque.
 */
export type Wallet = { id: string; name: string; packages: string[] };

export const WALLETS: Wallet[] = [
  { id: 'yape', name: 'Yape', packages: ['com.bcp.innovacxion.yapeapp'] },
  { id: 'plin_interbank', name: 'Plin', packages: ['pe.com.interbank.mobilebanking'] },
  { id: 'plin_bbva', name: 'Plin', packages: ['com.bbva.nxt_peru'] },
  { id: 'plin_scotiabank', name: 'Plin', packages: ['pe.com.scotiabank.blpm.android.client'] },
];

export const DEFAULT_ENABLED = WALLETS.map((w) => w.id);

/** {paquete: nombre} para el servicio nativo, a partir de las billeteras activas y apps extra. */
export function watchedPackages(enabledIds: string[], custom: Record<string, string>): Record<string, string> {
  const map: Record<string, string> = {};
  for (const w of WALLETS) if (enabledIds.includes(w.id)) for (const p of w.packages) map[p] = w.name;
  return { ...map, ...custom };
}
