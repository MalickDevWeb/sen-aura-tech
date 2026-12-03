/**
 * Graphique d'une seule série en SVG, sans bibliothèque (une seule implémentation) :
 *   - variant "area" : courbe + aire (activité, tendance) ;
 *   - variant "bar"  : histogramme (chiffre d'affaires par jour, missions par mois).
 * Le titre de la carte nomme la série : pas de légende. Survol / flèches clavier → infobulle ;
 * tableau des valeurs pour les lecteurs d'écran. Données réelles uniquement (0 si aucune).
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { compact, type ChartPoint } from "./series";
import { computeGeometry } from "./geometry";
import { ChartHoverMarker, ChartMarks, ChartSrTable } from "./ChartMarks";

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

  const geo = useMemo(
    () => computeGeometry({ points, width, height, yAxis, formatTick, bar, n }),
    [points, width, height, yAxis, formatTick, bar, n],
  );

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

          <ChartMarks points={points} geo={geo} bar={bar} hover={hover} gradId={gradId} />

          {hp && hover !== null && !bar && <ChartHoverMarker geo={geo} hover={hover} value={hp.value} />}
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

      <ChartSrTable points={points} label={label} periodHeader={periodHeader} formatValue={formatValue} />
    </div>
  );
};
