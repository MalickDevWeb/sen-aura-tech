import React from "react";
import { cardClass } from "@/shared/ui";

/* ---------------- Card frame ---------------- */

interface CatalogCardProps {
  media: React.ReactNode;
  footer?: React.ReactNode;
  /** "row" : vignette + texte + action en ligne sur mobile, empilé dès sm */
  orientation?: "stack" | "row";
  className?: string;
  children: React.ReactNode;
}

export const CatalogCard: React.FC<CatalogCardProps> = ({
  media,
  footer,
  orientation = "stack",
  className = "",
  children,
}) => {
  const row = orientation === "row";
  return (
    <article
      className={`${cardClass} group flex h-full overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-raised ${
        row ? "flex-row items-center gap-3 p-3 sm:flex-col sm:items-stretch sm:gap-0 sm:p-0" : "flex-col"
      } ${className}`}
    >
      {media}
      <div className={`flex min-w-0 flex-1 flex-col ${row ? "sm:px-5 sm:pt-4" : "px-3 pt-3 sm:px-4 sm:pt-4"}`}>
        {children}
      </div>
      {footer && <div className={row ? "shrink-0 sm:mt-auto sm:p-5 sm:pt-4" : "mt-auto p-3 pt-3 sm:p-4"}>{footer}</div>}
    </article>
  );
};

export const CatalogSkeleton: React.FC = () => (
  <div className={`${cardClass} animate-pulse overflow-hidden`} aria-hidden="true">
    <div className="aspect-[4/3] bg-ink-100" />
    <div className="space-y-2 p-4">
      <div className="h-3 w-1/3 rounded-full bg-ink-100" />
      <div className="h-4 w-3/4 rounded-full bg-ink-100" />
      <div className="h-9 w-full rounded-full bg-ink-100" />
    </div>
  </div>
);
