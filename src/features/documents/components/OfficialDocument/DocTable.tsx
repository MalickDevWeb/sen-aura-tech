/** Sections numérotées, tableaux et notes des documents officiels. */
import React from "react";

/* ---------------- Sections et tableaux ---------------- */

export const DocSection: React.FC<{ n?: number; title: React.ReactNode; children: React.ReactNode }> = ({
  n,
  title,
  children,
}) => (
  <section className="mt-5">
    <h3 className="mb-1.5 text-[14px] font-extrabold uppercase tracking-[0.01em] text-navy-900">
      {n ? `${n}. ` : ""}
      {typeof title === "string" ? title.replace(/^\s*\d+\.\s*/, "") : title}
    </h3>
    {children}
  </section>
);

export interface DocColumn {
  header: React.ReactNode;
  align?: "left" | "right" | "center";
  /** Largeur en px (sinon : colonne extensible) */
  width?: number;
}

const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;
const TONE = {
  navy: { head: "bg-navy-900 text-on-strong", zebra: "bg-[#f5f8fb]" },
  gold: { head: "bg-gold-600 text-on-strong", zebra: "bg-[#faf6ec]" },
} as const;

export const DocTable: React.FC<{
  columns: DocColumn[];
  rows: React.ReactNode[][];
  tone?: keyof typeof TONE;
  empty?: string;
}> = ({ columns, rows, tone = "navy", empty = "Aucune ligne" }) => (
  <table className="w-full border-collapse text-[12px]">
    <thead>
      <tr className={TONE[tone].head}>
        {columns.map((c, i) => (
          <th
            key={i}
            style={c.width ? { width: c.width } : undefined}
            className={`border-r border-white/40 px-2 py-1.5 text-[12px] font-bold last:border-r-0 ${ALIGN[c.align ?? "left"]}`}
          >
            {c.header}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.length === 0 && (
        <tr>
          <td colSpan={columns.length} className="border border-ink-200 px-2 py-3 text-center text-ink-500">
            {empty}
          </td>
        </tr>
      )}
      {rows.map((cells, r) => (
        <tr key={r} className={r % 2 ? TONE[tone].zebra : "bg-white"}>
          {cells.map((cell, i) => (
            <td
              key={i}
              className={`border border-ink-200 px-2 py-[5px] tabular-nums ${ALIGN[columns[i]?.align ?? "left"]}`}
            >
              {cell}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

/** Ligne explicative grise sous un tableau */
export const DocNote: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="mt-1.5 px-2 text-[11.5px] text-ink-500">{children}</p>
);
