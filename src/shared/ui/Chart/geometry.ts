import type { ChartPoint } from "./series";
import { niceTicks } from "./series";

interface GeometryInput {
  points: ChartPoint[];
  width: number;
  height: number;
  yAxis: boolean;
  formatTick: (n: number) => string;
  bar: boolean;
  n: number;
}

/** Échelles, marges, tracés et espacement des libellés du graphique. */
export function computeGeometry({ points, width, height, yAxis, formatTick, bar, n }: GeometryInput) {
  const ticks = niceTicks(Math.max(1, ...points.map((p) => p.value)));
  const yMax = ticks[ticks.length - 1] || 1;
  const tickChars = yAxis ? Math.max(...ticks.map((t) => formatTick(t).length)) : 0;
  const pad = {
    top: 12,
    right: bar ? 4 : 12,
    bottom: 26,
    left: yAxis ? Math.round(tickChars * 6.5 + 14) : bar ? 4 : 12,
  };
  const iw = Math.max(1, width - pad.left - pad.right);
  const ih = height - pad.top - pad.bottom;
  const slot = iw / Math.max(1, n);
  // Barres : centre de chaque créneau ; courbe : de bord à bord.
  const x = (i: number) => (bar ? pad.left + (i + 0.5) * slot : pad.left + (n <= 1 ? iw / 2 : (i * iw) / (n - 1)));
  const y = (v: number) => pad.top + ih - (v / yMax) * ih;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const area = n ? `${line} L${x(n - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z` : "";
  // Espacement des libellés X selon leur longueur
  const labelW = Math.max(1, ...points.map((p) => p.short.length)) * 6.5 + 16;
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / labelW))));
  const barW = Math.max(3, Math.min(24, slot - Math.max(2, slot * 0.25)));
  return { ticks, pad, iw, ih, slot, x, y, line, area, every, barW };
}

export type ChartGeometry = ReturnType<typeof computeGeometry>;
