/**
 * Composants d'affichage de données réutilisés dans tous les espaces :
 * StatCard, ActivityList, EmptyState, Rating, PriceDisplay, UserAvatar.
 */
import React from "react";
import Image from "next/image";
import { formatCurrency } from "@/config/constants";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { cardClass } from "./Card";

/* ---------------- StatCard ---------------- */
export type StatTone = "navy" | "gold" | "success" | "info";
const STAT_TONES: Record<StatTone, string> = {
  navy: "bg-navy-50 text-navy-700",
  gold: "bg-gold-100 text-gold-700",
  success: "bg-[#dcfce7] text-[#15803d]",
  info: "bg-[#e0f2fe] text-[#0369a1]",
};

export const StatCard: React.FC<{
  icon: React.ReactNode;
  value: React.ReactNode;
  label: React.ReactNode;
  tone?: StatTone;
  onClick?: () => void;
}> = ({ icon, value, label, tone = "navy", onClick }) => {
  const body = (
    <>
      {/* Mobile et tablette : tuile compacte (maquettes) ; ordinateur inchangé */}
      <span
        className={`mx-auto flex h-9 w-9 items-center justify-center rounded-xl lg:h-10 lg:w-10 ${STAT_TONES[tone]}`}
      >
        {icon}
      </span>
      <span className="mt-1.5 block text-[19px] font-extrabold leading-none text-navy-900 lg:mt-2 lg:text-[22px]">
        {value}
      </span>
      <span className="mt-1 block text-[11.5px] leading-tight text-ink-600 lg:text-[12.5px] lg:leading-normal">
        {label}
      </span>
    </>
  );
  const cls = `${cardClass} block w-full px-2 py-3 text-center lg:p-4`;
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} transition-shadow hover:shadow-raised`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
};

/* ---------------- ActivityList ---------------- */
export interface ActivityItem {
  id: string;
  icon?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode; // ex. date, statut
  onClick?: () => void;
}

export const ActivityList: React.FC<{ items: ActivityItem[]; empty?: React.ReactNode }> = ({ items, empty }) => {
  if (!items.length) return <>{empty ?? <EmptyState title="Aucune activité pour le moment" />}</>;
  return (
    <ul className="divide-y divide-ink-100">
      {items.map((it) => {
        const row = (
          <>
            {it.icon && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-600">
                {it.icon}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold text-navy-900">{it.title}</span>
              {it.subtitle && <span className="block truncate text-[12.5px] text-ink-600">{it.subtitle}</span>}
            </span>
            {/* Mobile et tablette : le statut passe sous le titre (sinon il tronque le titre) */}
            {it.meta && (
              <span
                className={`shrink-0 text-[12px] text-ink-500 max-lg:justify-self-start ${it.icon ? "max-lg:col-start-2" : ""}`}
              >
                {it.meta}
              </span>
            )}
          </>
        );
        // Sous lg : grille icône | texte, statut en 2e ligne ; sur ordinateur : une seule ligne flex
        const mobileGrid = `max-lg:grid max-lg:gap-x-3 max-lg:gap-y-1.5 ${it.icon ? "max-lg:grid-cols-[2.5rem_minmax(0,1fr)]" : "max-lg:grid-cols-1"}`;
        return (
          <li key={it.id}>
            {it.onClick ? (
              <button
                type="button"
                onClick={it.onClick}
                className={`flex w-full items-center gap-3 py-3 text-left hover:bg-ink-50 ${mobileGrid}`}
              >
                {row}
              </button>
            ) : (
              <div className={`flex items-center gap-3 py-3 ${mobileGrid}`}>{row}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
};

/* ---------------- EmptyState ---------------- */
export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: React.ReactNode;
  text?: React.ReactNode;
  action?: React.ReactNode;
}> = ({ icon, title, text, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-ink-50 px-6 py-10 text-center">
    {icon && (
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-ink-500">{icon}</span>
    )}
    <p className="text-[15px] font-semibold text-navy-900">{title}</p>
    {text && <p className="mt-1 max-w-sm text-[13.5px] text-ink-600">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/* ---------------- Rating ---------------- */
export const Rating: React.FC<{ value: number; count?: number; className?: string }> = ({
  value,
  count,
  className = "",
}) => {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  const full = Math.round(v);
  return (
    <span
      className={`inline-flex items-center gap-1 text-[12.5px] text-ink-600 ${className}`}
      aria-label={`Note ${v.toFixed(1)} sur 5${count !== undefined ? `, ${count} avis` : ""}`}
    >
      <span aria-hidden="true" className="tracking-[-0.05em]">
        <span className="text-gold-500">{"★".repeat(full)}</span>
        <span className="text-ink-200">{"★".repeat(5 - full)}</span>
      </span>
      <span className="font-semibold text-navy-900">{v.toFixed(1)}</span>
      {count !== undefined && <span>({count} avis)</span>}
    </span>
  );
};

/* ---------------- PriceDisplay ---------------- */
/** Prix en FCFA converti dans la devise choisie dans l'en-tête. */
/**
 * Prix en FCFA converti dans la devise choisie dans l'en-tête.
 * variant "price" (défaut) : 0 → « Gratuit ». variant "amount" (solde, commission, dû) : 0 → « 0 FCFA ».
 */
export const PriceDisplay: React.FC<{
  amountFcfa: number | null | undefined;
  className?: string;
  free?: string;
  onQuote?: string;
  variant?: "price" | "amount";
}> = ({ amountFcfa, className = "", free = "Gratuit", onQuote = "Sur devis", variant = "price" }) => {
  const { currency } = useSiteNav();
  const amount = Number(amountFcfa);
  const text =
    amountFcfa == null || Number.isNaN(amount)
      ? variant === "amount"
        ? formatCurrency(0, currency)
        : onQuote
      : amount === 0 && variant === "price"
        ? free
        : formatCurrency(amount, currency);
  return <span className={`font-extrabold text-navy-900 ${className}`}>{text}</span>;
};

/* ---------------- UserAvatar ---------------- */
export const UserAvatar: React.FC<{ name?: string; src?: string | null; size?: number; className?: string }> = ({
  name = "",
  src,
  size = 40,
  className = "",
}) => {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return src ? (
    <Image
      src={src}
      alt={name}
      width={size}
      height={size}
      unoptimized
      className={`shrink-0 rounded-full object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-navy-900 font-bold text-gold-500 ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-label={name}
    >
      {initials || "?"}
    </span>
  );
};
