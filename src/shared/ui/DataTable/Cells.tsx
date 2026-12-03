import React from "react";

/** Cellule sur deux lignes : intitulé + précision (référence, catégorie…), avec pastille d'icône optionnelle. */
export const CellText: React.FC<{ title: React.ReactNode; sub?: React.ReactNode; icon?: React.ReactNode }> = ({
  title,
  sub,
  icon,
}) => (
  <span className="flex min-w-0 items-center gap-3">
    {icon && (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
        {icon}
      </span>
    )}
    <span className="min-w-0 md:max-w-[17rem] 2xl:max-w-[26rem]">
      <span
        className="line-clamp-2 font-semibold text-navy-900 md:line-clamp-1"
        title={typeof title === "string" ? title : undefined}
      >
        {title}
      </span>
      {sub && <span className="block truncate text-[12.5px] text-ink-500">{sub}</span>}
    </span>
  </span>
);

/** Texte secondaire d'une cellule (date, référence) : gris, sans retour à la ligne. */
export const CellMuted: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = "",
}) => <span className={`whitespace-nowrap text-ink-600 ${className}`}>{children}</span>;
