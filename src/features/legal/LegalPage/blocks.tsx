import React from "react";

/** Ligne « libellé : valeur », masquée si la valeur est vide. */
export const Info: React.FC<{ label: string; value?: string | null }> = ({ label, value }) =>
  value?.trim() ? (
    <li>
      <span className="font-semibold text-navy-900">{label} :</span> {value}
    </li>
  ) : null;

export const Block: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-2">
    <h2 className="font-display text-[19px] font-extrabold text-navy-900">{title}</h2>
    <div className="space-y-2 text-[15px] leading-relaxed text-ink-700 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
      {children}
    </div>
  </section>
);
