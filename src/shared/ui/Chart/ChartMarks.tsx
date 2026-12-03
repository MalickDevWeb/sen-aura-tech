import React from "react";
import type { ChartPoint } from "./series";
import type { ChartGeometry } from "./geometry";

interface ChartMarksProps {
  points: ChartPoint[];
  geo: ChartGeometry;
  bar: boolean;
  hover: number | null;
  gradId: string;
}

/** Barres (histogramme) ou courbe + aire. */
export const ChartMarks: React.FC<ChartMarksProps> = ({ points, geo, bar, hover, gradId }) => {
  const { pad } = geo;
  return bar ? (
    <>
      {points.map((p, i) => {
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
      })}
    </>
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
  );
};

/** Repère vertical et point de la valeur survolée (courbe). */
export const ChartHoverMarker: React.FC<{ geo: ChartGeometry; hover: number; value: number }> = ({
  geo,
  hover,
  value,
}) => (
  <g pointerEvents="none">
    <line
      x1={geo.x(hover)}
      x2={geo.x(hover)}
      y1={geo.pad.top}
      y2={geo.y(0)}
      className="stroke-ink-300"
      strokeDasharray="3 3"
    />
    <circle cx={geo.x(hover)} cy={geo.y(value)} r={5} fill="currentColor" className="stroke-white" strokeWidth={2} />
  </g>
);

/** Tableau des valeurs pour les lecteurs d'écran. */
export const ChartSrTable: React.FC<{
  points: ChartPoint[];
  label: string;
  periodHeader: string;
  formatValue: (n: number) => string;
}> = ({ points, label, periodHeader, formatValue }) => (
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
);
