/** Espaces connectés : marque, barre inférieure mobile, menu latéral. */
import React from "react";
import { SatLogo } from "@/shared/layouts/public/SatLogo";
import { Ellipsis } from "lucide-react";
import { DashboardMenuItem } from "./types";

export const isActive = (item: DashboardMenuItem, activeId: string) =>
  item.id === activeId || !!item.match?.includes(activeId);

export const BrandMark: React.FC<{ onDark?: boolean }> = ({ onDark }) => (
  <SatLogo tone={onDark ? "light" : "auto"} className="h-7 w-auto" />
);

/**
 * Barre inférieure des espaces connectés — MOBILE ET TABLETTE (< lg) : 4 onglets du rôle + « Plus » (menu complet).
 * Les icônes viennent du menu du rôle (une seule source) ; sur ordinateur, la barre latérale reste seule.
 */
export const MobileBottomBar: React.FC<{
  tabs: { id: string; label: string }[];
  menu: DashboardMenuItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onMore: () => void;
  moreOpen: boolean;
}> = ({ tabs, menu, activeId, onSelect, onMore, moreOpen }) => {
  const items = tabs
    .map((t) => ({ tab: t, item: menu.find((m) => m.id === t.id) }))
    .filter((x): x is { tab: { id: string; label: string }; item: DashboardMenuItem } => !!x.item);
  const anyActive = items.some((x) => isActive(x.item, activeId));
  const cell = (active: boolean) =>
    `relative flex flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[11px] transition-colors ${
      active ? "font-semibold text-navy-900" : "font-medium text-ink-500 hover:text-navy-900"
    }`;
  return (
    <nav
      aria-label="Navigation rapide de l'espace"
      className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-ink-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(8_40_80/0.06)] backdrop-blur"
    >
      <ul className="mx-auto flex h-16 max-w-[640px] items-stretch justify-around px-1">
        {items.map(({ tab, item }) => {
          const Icon = item.icon;
          const active = isActive(item, activeId);
          return (
            <li key={tab.id} className="flex flex-1">
              <button
                type="button"
                onClick={() => onSelect(item.id)}
                aria-current={active ? "page" : undefined}
                className={cell(active)}
              >
                {active && <span aria-hidden="true" className="absolute top-0 h-[3px] w-8 rounded-full bg-gold-500" />}
                <span className="relative">
                  <Icon className="h-[22px] w-[22px]" />
                  {typeof item.badge === "number" && item.badge > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-navy-950">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                </span>
                {tab.label}
              </button>
            </li>
          );
        })}
        <li className="flex flex-1">
          <button
            type="button"
            onClick={onMore}
            aria-expanded={moreOpen}
            aria-label="Plus : menu complet de l'espace"
            className={cell(!anyActive)}
          >
            {!anyActive && <span aria-hidden="true" className="absolute top-0 h-[3px] w-8 rounded-full bg-gold-500" />}
            <Ellipsis className="h-[22px] w-[22px]" />
            Plus
          </button>
        </li>
      </ul>
    </nav>
  );
};

/** Entrées consécutives de même `section` regroupées (un groupe sans titre si le menu n'a pas de sections). */
const groupBySection = (items: DashboardMenuItem[]) =>
  items.reduce<{ title?: string; items: DashboardMenuItem[] }[]>((groups, item) => {
    const last = groups[groups.length - 1];
    if (last && last.title === item.section) last.items.push(item);
    else groups.push({ title: item.section, items: [item] });
    return groups;
  }, []);

/**
 * Liste d'entrées de menu ; `onDark` = barre latérale marine, sinon panneau clair (Drawer mobile).
 * Les entrées qui ont une `section` sont rangées en sous-groupes titrés, séparés par un filet.
 */
export const MenuList: React.FC<{
  items: DashboardMenuItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onDark: boolean;
  label: string;
}> = ({ items, activeId, onSelect, onDark, label }) => (
  <div aria-label={label} role="group">
    {groupBySection(items).map((group, gi) => (
      <div
        key={group.title ?? gi}
        className={gi > 0 ? `mt-3 border-t pt-3 ${onDark ? "border-navy-700/70" : "border-ink-100"}` : ""}
      >
        {group.title && (
          <p
            className={`mb-1 px-3 text-[11px] font-bold uppercase tracking-[0.12em] ${onDark ? "text-navy-300" : "text-ink-500"}`}
          >
            {group.title}
          </p>
        )}
        <ul className="space-y-1" aria-label={group.title ?? label}>
          {group.items.map((item) => (
            <MenuEntry
              key={item.id}
              item={item}
              active={isActive(item, activeId)}
              onSelect={onSelect}
              onDark={onDark}
            />
          ))}
        </ul>
      </div>
    ))}
  </div>
);

const MenuEntry: React.FC<{
  item: DashboardMenuItem;
  active: boolean;
  onSelect: (id: string) => void;
  onDark: boolean;
}> = ({ item, active, onSelect, onDark }) => {
  const Icon = item.icon;
  const tone = active
    ? "bg-gold-500 text-navy-950 font-bold shadow-gold"
    : onDark
      ? "text-navy-100 hover:bg-navy-800 hover:text-on-strong font-medium"
      : "text-navy-900 hover:bg-ink-100 font-medium";
  const badgeTone = active
    ? "bg-navy-950/15 text-navy-950"
    : onDark
      ? "bg-navy-800 text-gold-300"
      : "bg-ink-100 text-navy-700";
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(item.id)}
        aria-current={active ? "page" : undefined}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-gold-500 ${tone}`}
      >
        <Icon
          className={`h-[18px] w-[18px] shrink-0 ${active ? "text-navy-950" : onDark ? "text-gold-400" : "text-gold-600"}`}
        />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {item.badge !== undefined && item.badge !== null && item.badge !== "" && (
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeTone}`}>{item.badge}</span>
        )}
      </button>
    </li>
  );
};
