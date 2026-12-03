/** Récapitulatif, total, conditions, mentions finales et pied de page. */
import React from "react";
import { numberToFrenchWords } from "@/services/documents/numberToFrenchWords";
import { DocSection } from "./DocTable";
import { docFcfa } from "./format";

/* ---------------- Récapitulatif et total ---------------- */

export const DocSummary: React.FC<{ rows: [React.ReactNode, React.ReactNode][] }> = ({ rows }) =>
  rows.length ? (
    <table className="mt-2 w-full border-collapse text-[13px]">
      <tbody>
        {rows.map(([label, value], i) => (
          <tr key={i}>
            <td className="border border-ink-200 px-3 py-2">{label}</td>
            <td className="w-[33%] border border-ink-200 px-3 py-2 text-right tabular-nums">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  ) : null;

export const DocTotal: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="mt-1.5 flex items-center border-l-[5px] border-gold-600 bg-navy-900 py-3.5 text-[12.5px] font-extrabold uppercase text-on-strong">
    <span className="flex-1 pl-3">{label}</span>
    <span className="w-[33%] pr-3 text-left tabular-nums">{value}</span>
  </div>
);

/* ---------------- Conditions, mentions finales, pied ---------------- */

export const DocConditions: React.FC<{ n?: number; title?: string; items: (string | false | null | undefined)[] }> = ({
  n,
  title = "Conditions et périmètre",
  items,
}) => {
  const list = items.filter(Boolean) as string[];
  if (!list.length) return null;
  const half = Math.ceil(list.length / 2);
  return (
    <DocSection n={n} title={title}>
      <div className="grid grid-cols-2 gap-x-6 text-[11.5px] leading-snug">
        {[list.slice(0, half), list.slice(half)].map((col, i) => (
          <ul key={i} className="space-y-1.5">
            {col.map((t) => (
              <li key={t}>• {t}</li>
            ))}
          </ul>
        ))}
      </div>
    </DocSection>
  );
};

/** « Arrêtée à la somme de : … » + remerciement, centrés (comme la référence). */
export const DocClosing: React.FC<{ amount: number; verb?: "Arrêtée" | "Arrêté"; company: string; phone?: string }> = ({
  amount,
  verb = "Arrêtée",
  company,
  phone,
}) => {
  const words = numberToFrenchWords(amount).replace(/\.\s*$/, "");
  return (
    <div className="mt-5 space-y-1 text-center text-[12.5px] text-ink-500">
      <p>
        {verb} à la somme de : {words.charAt(0).toUpperCase() + words.slice(1)} ({docFcfa(amount)}).
      </p>
      <p>{["Merci pour votre confiance", company, phone].filter(Boolean).join(" • ")}</p>
    </div>
  );
};

export const DocFooter: React.FC<{ left: React.ReactNode; right: React.ReactNode }> = ({ left, right }) => (
  <footer className="mt-8 flex items-end justify-between gap-6 border-t border-ink-200 pt-2 text-[10.5px] text-ink-500">
    <span>{left}</span>
    <span className="text-right">{right}</span>
  </footer>
);
