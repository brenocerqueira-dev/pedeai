export type MatchingAudience = 'compradores' | 'vendedores';

export function matchingAlertMessage(count: number | undefined, audience: MatchingAudience): string {
  const total = Number.isFinite(count) ? Math.max(0, Math.trunc(count!)) : 0;
  const noun = audience === 'compradores' ? 'comprador' : 'vendedor';
  const nounPlural = audience === 'compradores' ? 'compradores' : 'vendedores';

  if (total === 1) return `1 possível ${noun} compatível foi alertado.`;
  return `${total} possíveis ${nounPlural} compatíveis foram alertados.`;
}
