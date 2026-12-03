import React from "react";

export const cardClass = "rounded-2xl border border-ink-100 bg-white shadow-card";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Espacement intérieur */
  padding?: "none" | "sm" | "md" | "lg";
  /** Effet au survol (cartes cliquables) */
  interactive?: boolean;
  as?: "div" | "section" | "article" | "li";
}

const PADDING = { none: "", sm: "p-4", md: "p-5", lg: "p-6 lg:p-8" };

export const Card: React.FC<CardProps> = ({ padding = "md", interactive, as = "div", className = "", ...rest }) => {
  const Tag = as as React.ElementType;
  return (
    <Tag
      className={`${cardClass} ${PADDING[padding]} ${interactive ? "transition-all hover:-translate-y-0.5 hover:shadow-raised" : ""} ${className}`}
      {...rest}
    />
  );
};

/** Titre de carte avec action optionnelle à droite (ex. « Voir tout → »). */
export const CardHeader: React.FC<{ title: React.ReactNode; action?: React.ReactNode; className?: string }> = ({
  title,
  action,
  className = "",
}) => (
  <div className={`mb-4 flex items-center justify-between gap-3 ${className}`}>
    <h3 className="text-[16px] font-bold text-navy-900">{title}</h3>
    {action}
  </div>
);
