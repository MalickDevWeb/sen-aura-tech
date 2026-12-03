/**
 * Modèle officiel des documents SEN AURA TECH (factures, reçus, devis) — mise en page de référence :
 *   logo à gauche, type de document (FACTURE / DEVIS…) à droite, filet or ;
 *   tableau Prestataire / Client, ligne Objet ;
 *   sections numérotées (« 1. PRESTATIONS… ») avec tableaux à en-tête marine (ou or) et lignes alternées ;
 *   récapitulatif, bandeau « TOTAL NET À PAYER » marine ; conditions sur deux colonnes ;
 *   « Arrêtée à la somme de… » et remerciement centrés ; pied de page en bas de la feuille.
 * Une page A4 = 794 × 1123 px. Le PDF est la copie exacte de ce rendu (services/documents/domToPdf).
 * Toujours clair (data-theme="light"), quel que soit le thème de l'utilisateur.
 */
import React, { forwardRef } from "react";
import { documentLogoUrl, useSystemConfig } from "@/config/system-config";
import { numberToFrenchWords } from "@/services/documents/numberToFrenchWords";

export const A4_WIDTH = 794;
const A4_HEIGHT = 1123;

/** Montant au format de la référence : « 200 000 FCFA » (espaces fines insécables). */
export const docFcfa = (n: number) => `${Math.round(Number(n) || 0).toLocaleString("fr-FR")} FCFA`;
/** Nombre seul (colonnes « Valeur (FCFA) ») */
export const docNumber = (n: number) => Math.round(Number(n) || 0).toLocaleString("fr-FR");
export const docDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });

/* ---------------- Feuille ---------------- */

export const DocSheet = forwardRef<HTMLElement, { id?: string; children: React.ReactNode; footer: React.ReactNode }>(
  ({ id, children, footer }, ref) => (
    <article
      ref={ref}
      id={id}
      data-theme="light"
      style={{ width: A4_WIDTH, minHeight: A4_HEIGHT }}
      className="flex flex-col bg-white px-[56px] pb-6 pt-10 text-[12px] leading-snug text-navy-900 shadow-card"
    >
      <div className="flex-1">{children}</div>
      {footer}
    </article>
  ),
);
DocSheet.displayName = "DocSheet";

/* ---------------- En-tête ---------------- */

export const DocHeader: React.FC<{
  kind: string;
  number: string;
  date: string;
  subtitle?: React.ReactNode;
  extra?: React.ReactNode;
}> = ({ kind, number, date, subtitle, extra }) => {
  const config = useSystemConfig();
  return (
    <header>
      <div className="flex items-start justify-between gap-8">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo configurable (Cloudinary) capturé dans le PDF */}
        <img
          src={documentLogoUrl(config)}
          alt={config.branding?.name || "SEN AURA TECH"}
          crossOrigin="anonymous"
          className="h-[132px] w-auto max-w-[240px] object-contain"
        />
        <div className="pt-3 text-right">
          <h2 className="font-display text-[38px] font-extrabold uppercase leading-none tracking-wide text-navy-900">
            {kind}
          </h2>
          <p className="mt-5 text-[12.5px] font-bold text-ink-500">N° {number}</p>
          <p className="mt-1.5 text-[12.5px] text-ink-500">{date}</p>
          {subtitle && <p className="mt-1.5 text-[12.5px] text-ink-500">{subtitle}</p>}
          {extra && <div className="mt-2">{extra}</div>}
        </div>
      </div>
      <div className="mt-3 h-[3px] bg-gold-600" />
    </header>
  );
};

/* ---------------- Prestataire / Client ---------------- */

export interface DocParty {
  label: string;
  lines: (string | false | null | undefined)[];
}

export const DocParties: React.FC<{ seller: DocParty; client: DocParty }> = ({ seller, client }) => (
  <section className="mt-9 grid grid-cols-2 border border-ink-200 text-[12px]">
    {[seller, client].map((p, i) => (
      <div key={p.label} className={i ? "border-l border-ink-200" : ""}>
        <p className="border-b border-ink-200 bg-[#f3f6fa] px-3 py-2.5 text-[10.5px] font-bold uppercase tracking-wide text-ink-500">
          {p.label}
        </p>
        <div className="space-y-0.5 px-3 py-3">
          {p.lines.filter(Boolean).map((l, j) => (
            <p key={j} className={j === 0 ? "font-medium" : ""}>
              {l}
            </p>
          ))}
        </div>
      </div>
    ))}
  </section>
);

export const DocObjet: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <section className="mt-3 flex border border-ink-200 text-[12.5px]">
    <p className="flex w-[78px] shrink-0 items-center justify-center bg-[#f3f6fa] text-[10.5px] font-bold uppercase tracking-wide text-ink-500">
      Objet
    </p>
    <div className="px-3 py-2.5 leading-relaxed">{children}</div>
  </section>
);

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

/* ---------------- Informations SEN AURA TECH (réglages) ---------------- */

/** Prestataire : réglages de l'administration (Informations légales, Contacts). Rien d'inventé : vide = non affiché. */
export function useDocumentCompany() {
  const c = useSystemConfig();
  const name = [c.legal?.companyName || c.branding?.name || "SEN AURA TECH", c.legal?.legalForm]
    .filter(Boolean)
    .join(" ");
  const phone = c.contacts?.phone || c.contacts?.whatsapp || "";
  const address = c.legal?.headOffice || c.contacts?.address || "Sénégal";
  const legal = [c.legal?.ninea && `NINEA : ${c.legal.ninea}`, c.legal?.rccm && `RCCM : ${c.legal.rccm}`]
    .filter(Boolean)
    .join(" · ");
  return {
    name,
    phone,
    email: c.contacts?.email || "",
    address,
    website: "www.senauratech.com",
    /** Ligne de pied gauche : « SEN AURA TECH | Solutions numériques & ingénierie logicielle » */
    footerLeft: `${name}  |  Solutions numériques & ingénierie logicielle`,
    /** Pied droit : identifiants légaux s'ils sont renseignés, sinon « Document professionnel » */
    footerRight: legal || "Document professionnel",
  };
}
