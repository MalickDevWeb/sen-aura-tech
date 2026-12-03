export interface ChartPoint {
  /** Libellé complet (infobulle, tableau) */
  label: string;
  /** Libellé court de l'axe X */
  short: string;
  value: number;
}

type DateInput = string | number | Date | null | undefined;

/**
 * Série quotidienne sur les `days` derniers jours (aujourd'hui inclus, jours sans donnée = 0).
 * Sans `value`, compte les éléments ; avec `value`, additionne (ex. montant des commandes).
 */
export function dailySeries<T>(
  items: T[],
  getDate: (item: T) => DateInput,
  { days = 30, value, now = Date.now() }: { days?: number; value?: (item: T) => number; now?: number } = {},
): ChartPoint[] {
  const end = new Date(now);
  end.setHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setDate(end.getDate() - (days - 1));
  const sums = new Array(days).fill(0);
  for (const it of items) {
    const raw = getDate(it);
    if (raw === null || raw === undefined || raw === "" || raw === 0) continue;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) continue;
    d.setHours(0, 0, 0, 0);
    const i = Math.round((d.getTime() - start.getTime()) / 86400000);
    if (i >= 0 && i < days) sums[i] += value ? Number(value(it)) || 0 : 1;
  }
  return sums.map((v, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return {
      value: v,
      label: d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }),
      short: d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
    };
  });
}

/** Graduations « rondes » de 0 à max (au plus ~5 intervalles). */
export function niceTicks(max: number): number[] {
  if (max <= 4) return Array.from({ length: Math.max(1, Math.ceil(max)) + 1 }, (_, i) => i);
  const step = Math.pow(10, Math.floor(Math.log10(max / 4)));
  const nice = [1, 2, 5, 10].map((m) => m * step).find((s) => max / s <= 5) ?? step * 10;
  const top = Math.ceil(max / nice) * nice;
  return Array.from({ length: Math.round(top / nice) + 1 }, (_, i) => i * nice);
}

export const compact = new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 });
