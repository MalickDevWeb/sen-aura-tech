/** Feuille A4, en-tête, tableau Prestataire / Client et ligne Objet. */
import React, { forwardRef } from "react";
import { documentLogoUrl, useSystemConfig } from "@/config/system-config";
import { A4_HEIGHT, A4_WIDTH } from "./format";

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
