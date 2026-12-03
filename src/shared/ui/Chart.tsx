/**
 * Graphique d'une seule série en SVG, sans bibliothèque (une seule implémentation) :
 *   - variant "area" : courbe + aire (activité, tendance) ;
 *   - variant "bar"  : histogramme (chiffre d'affaires par jour, missions par mois).
 * Le titre de la carte nomme la série : pas de légende. Survol / flèches clavier → infobulle ;
 * tableau des valeurs pour les lecteurs d'écran. Données réelles uniquement (0 si aucune).
 */
import React, { useEffect, useMemo, useRef, useState } from "react";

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
function niceTicks(max: number): number[] {
  if (max <= 4) return Array.from({ length: Math.max(1, Math.ceil(max)) + 1 }, (_, i) => i);
  const step = Math.pow(10, Math.floor(Math.log10(max / 4)));
  const nice = [1, 2, 5, 10].map((m) => m * step).find((s) => max / s <= 5) ?? step * 10;
  const top = Math.ceil(max / nice) * nice;
  return Array.from({ length: Math.round(top / nice) + 1 }, (_, i) => i * nice);
}

const compact = new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 });

export interface ChartProps {
  points: ChartPoint[];
  /** Nom accessible (et légende du tableau lecteur d'écran) */
  label: string;
  variant?: "area" | "bar";
  /** Hauteur en px */
  height?: number;
  /** Valeur affichée dans l'infobulle (ex. montant) */
  formatValue?: (n: number) => string;
  /** Graduation de l'axe Y (défaut : nombre compact « 1,2 k ») */
  formatTick?: (n: number) => string;
  /** Axe Y gradué (défaut : oui) */
  yAxis?: boolean;
  /** En-tête de la 1re colonne du tableau lecteur d'écran */
  periodHeader?: string;
}

export const Chart: React.FC<ChartProps> = ({
  points,
  label,
  variant = "area",
  height = 240,
  formatValue = (n) => compact.format(n),
  formatTick = (n) => compact.format(n),
  yAxis = true,
  periodHeader = "Période",
}) => {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const bar = variant === "bar";

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    setWidth(Math.max(200, Math.round(el.clientWidth)));
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(200, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = points.length;

  const geo = useMemo(() => {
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
  }, [points, width, height, yAxis, formatTick, bar, n]);

  const indexAt = (clientX: number, rect: DOMRect) => {
    const rel = clientX - rect.left - geo.pad.left;
    const i = bar ? Math.floor(rel / geo.slot) : Math.round((rel / geo.iw) * (n - 1));
    return Math.max(0, Math.min(n - 1, i));
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (n) setHover(indexAt(e.clientX, e.currentTarget.getBoundingClientRect()));
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setHover((h) => Math.max(0, Math.min(n - 1, (h ?? n - 1) + (e.key === "ArrowLeft" ? -1 : 1))));
  };

  const hp = hover !== null ? points[hover] : null;
  const gradId = `chartfill-${label.replace(/\W/g, "")}`;
  const { pad } = geo;

  return (
    <div ref={wrap} className="relative w-full min-w-0" style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={label}
          tabIndex={0}
          onKeyDown={onKey}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          onBlur={() => setHover(null)}
          className="absolute left-0 top-0 block touch-none text-navy-700 outline-none focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-gold-500"
        >
          {!bar && (
            <defs>
              <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
          )}

          {/* Grille + axe Y */}
          {geo.ticks.map((t) => (
            <g key={t}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={geo.y(t)}
                y2={geo.y(t)}
                className={t === 0 ? "stroke-ink-200" : "stroke-ink-100"}
                strokeWidth={1}
              />
              {yAxis && (
                <text x={pad.left - 8} y={geo.y(t)} dy="0.32em" textAnchor="end" className="fill-ink-500 text-[11px]">
                  {formatTick(t)}
                </text>
              )}
            </g>
          ))}

          {/* Axe X */}
          {points.map((p, i) => {
            // Courbe : le dernier jour est toujours libellé ; on saute le libellé régulier trop proche de lui.
            const shown = bar ? i % geo.every === 0 : i === n - 1 || (i % geo.every === 0 && n - 1 - i >= geo.every);
            if (!shown) return null;
            const anchor = bar ? "middle" : i === 0 ? "start" : i === n - 1 ? "end" : "middle";
            return (
              <text key={i} x={geo.x(i)} y={height - 6} textAnchor={anchor} className="fill-ink-500 text-[11px]">
                {p.short}
              </text>
            );
          })}

          {bar ? (
            points.map((p, i) => {
              const h = p.value > 0 ? Math.max(3, geo.ih - (geo.y(p.value) - pad.top)) : 0;
              if (!h) return null;
              const w = geo.barW;
              const x0 = geo.x(i) - w / 2;
              const y0 = pad.top + geo.ih - h;
              const r = Math.min(4, w / 2, h);
              return (
                <path
                  key={i}
                  d={`M${x0},${y0 + h} L${x0},${y0 + r} Q${x0},${y0} ${x0 + r},${y0} L${x0 + w - r},${y0} Q${x0 + w},${y0} ${x0 + w},${y0 + r} L${x0 + w},${y0 + h} Z`}
                  className={hover === i ? "fill-gold-500" : "fill-navy-900"}
                  pointerEvents="none"
                />
              );
            })
          ) : (
            <>
              <path d={geo.area} fill={`url(#${gradId})`} />
              <path
                d={geo.line}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </>
          )}

          {hp && hover !== null && !bar && (
            <g pointerEvents="none">
              <line
                x1={geo.x(hover)}
                x2={geo.x(hover)}
                y1={pad.top}
                y2={geo.y(0)}
                className="stroke-ink-300"
                strokeDasharray="3 3"
              />
              <circle
                cx={geo.x(hover)}
                cy={geo.y(hp.value)}
                r={5}
                fill="currentColor"
                className="stroke-white"
                strokeWidth={2}
              />
            </g>
          )}
        </svg>
      )}

      {hp && hover !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-xl border border-ink-100 bg-white px-3 py-2 text-[12.5px] shadow-raised"
          style={{ left: Math.min(width - 70, Math.max(70, geo.x(hover))) }}
          aria-hidden="true"
        >
          <span className="block font-semibold capitalize text-navy-900">{hp.label}</span>
          <span className="block text-ink-600">{formatValue(hp.value)}</span>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {hp ? `${hp.label} : ${formatValue(hp.value)}` : ""}
      </p>

      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{periodHeader}</th>
            <th scope="col">Valeur</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p, i) => (
            <tr key={i}>
              <td>{p.label}</td>
              <td>{formatValue(p.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
