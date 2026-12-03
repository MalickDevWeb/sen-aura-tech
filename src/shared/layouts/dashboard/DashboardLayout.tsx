/**
 * DashboardLayout — UNE seule mise en page pour tous les espaces connectés
 * (client, prestataire pro, vendeur, formateur, ambassadeur, admin…).
 * Chaque rôle lui passe simplement un menu différent (données), jamais une copie du layout.
 *
 *   ≥ lg : barre latérale marine fixe + barre supérieure + contenu sur fond clair
 *   < lg : la barre latérale devient un Drawer ouvert par le bouton menu
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { SatLogo } from "@/shared/layouts/public/SatLogo";
import Image from "next/image";
import { Bell, ChevronDown, Ellipsis, Eye, Globe, LogOut, Menu, ShieldAlert } from "lucide-react";
import { Button, UserAvatar, ActivityList, EmptyState, type ActivityItem } from "@/shared/ui";
import { eventBus } from "@/shared/state/event-bus";
import { store, READ_ONLY_MESSAGE, VIEW_AS_EVENTS, type ViewAsState } from "@/shared/state/store";
import { Drawer } from "@/shared/overlays/Dialog";
import { ThemeToggle } from "@/shared/components/ThemeToggle";
import { DemoModeBadge } from "@/shared/components/DemoModeBadge";

export interface DashboardMenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
  /** Autres identifiants d'onglet qui activent aussi cette entrée (ex. « shop » pour « store ») */
  match?: string[];
}

export interface DashboardLayoutProps {
  user: { name: string; avatarUrl?: string | null; roleLabel: string };
  /** Libellé de l'espace (ex. « Espace Client ») — sous-titre de la barre supérieure */
  spaceLabel?: string;
  menu: DashboardMenuItem[];
  /** Raccourcis secondaires (activer un profil, quitter l'espace…) affichés sous un filet */
  secondaryMenu?: DashboardMenuItem[];
  /** Mobile et tablette : onglets de la barre inférieure (id d'une entrée de `menu` + libellé court) ; « Plus » ouvre le menu */
  mobileTabs?: { id: string; label: string }[];
  activeId: string;
  onSelect: (id: string) => void;
  /** Titre de page ; par défaut le libellé de l'entrée active */
  title?: React.ReactNode;
  onLogout: () => void;
  onNavigateToPublic: () => void;
  /** Actions supplémentaires dans la barre supérieure (masquées sur mobile) */
  topbarActions?: React.ReactNode;
  /** Contenu ajouté en tête du menu mobile (ex. sélecteur de profil) */
  drawerExtra?: React.ReactNode;
  notifications?: ActivityItem[];
  /** Ouverture du menu mobile contrôlée de l'extérieur (optionnel) */
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

const isActive = (item: DashboardMenuItem, activeId: string) => item.id === activeId || !!item.match?.includes(activeId);

const BrandMark: React.FC<{ onDark?: boolean }> = ({ onDark }) => (
  <SatLogo tone={onDark ? "light" : "auto"} className="h-7 w-auto" />
);

/**
 * Barre inférieure des espaces connectés — MOBILE ET TABLETTE (< lg) : 4 onglets du rôle + « Plus » (menu complet).
 * Les icônes viennent du menu du rôle (une seule source) ; sur ordinateur, la barre latérale reste seule.
 */
const MobileBottomBar: React.FC<{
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
              <button type="button" onClick={() => onSelect(item.id)} aria-current={active ? "page" : undefined} className={cell(active)}>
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
          <button type="button" onClick={onMore} aria-expanded={moreOpen} aria-label="Plus : menu complet de l'espace" className={cell(!anyActive)}>
            {!anyActive && <span aria-hidden="true" className="absolute top-0 h-[3px] w-8 rounded-full bg-gold-500" />}
            <Ellipsis className="h-[22px] w-[22px]" />
            Plus
          </button>
        </li>
      </ul>
    </nav>
  );
};

/** Liste d'entrées de menu ; `onDark` = barre latérale marine, sinon panneau clair (Drawer mobile). */
const MenuList: React.FC<{ items: DashboardMenuItem[]; activeId: string; onSelect: (id: string) => void; onDark: boolean; label: string }> = ({
  items,
  activeId,
  onSelect,
  onDark,
  label,
}) => (
  <ul className="space-y-1" aria-label={label}>
    {items.map((item) => {
      const active = isActive(item, activeId);
      const Icon = item.icon;
      const tone = active
        ? "bg-gold-500 text-navy-950 font-bold shadow-gold"
        : onDark
          ? "text-navy-100 hover:bg-navy-800 hover:text-on-strong font-medium"
          : "text-navy-900 hover:bg-ink-100 font-medium";
      const badgeTone = active ? "bg-navy-950/15 text-navy-950" : onDark ? "bg-navy-800 text-gold-300" : "bg-ink-100 text-navy-700";
      return (
        <li key={item.id}>
          <button
            type="button"
            onClick={() => onSelect(item.id)}
            aria-current={active ? "page" : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-gold-500 ${tone}`}
          >
            <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? "text-navy-950" : onDark ? "text-gold-400" : "text-gold-600"}`} />
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.badge !== undefined && item.badge !== null && item.badge !== "" && (
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeTone}`}>{item.badge}</span>
            )}
          </button>
        </li>
      );
    })}
  </ul>
);

/* ---------------- Bandeau « Mode consultation » (Voir comme) ---------------- */

const ROLE_SPACE_LABELS: Record<string, string> = {
  CLIENT: "Espace Client",
  PROFESSIONAL: "Espace Prestataire Pro",
  VENDEUR: "Espace Vendeur",
  FORMATEUR: "Espace Formateur",
  AMBASSADOR: "Espace Ambassadeur",
};

/** État de la consultation en cours + dernier refus d'écriture (affiché 6 s). */
function useViewAsBanner() {
  const [viewAs, setViewAs] = useState<ViewAsState | null>(store.viewAs);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [, tick] = useState(0);

  useEffect(() => {
    setViewAs(store.viewAs);
    const offChanged = eventBus.subscribe(VIEW_AS_EVENTS.CHANGED, (v) => setViewAs(v ?? null));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      if (!store.readOnlySession) return;
      setBlocked(READ_ONLY_MESSAGE);
      clearTimeout(timer);
      timer = setTimeout(() => setBlocked(null), 6000);
    };
    const offBlocked = eventBus.subscribe(VIEW_AS_EVENTS.BLOCKED, show);
    const onWindow = () => show();
    window.addEventListener("sat:read-only-blocked", onWindow);
    const clock = setInterval(() => tick((n) => n + 1), 30_000);
    return () => {
      offChanged();
      offBlocked();
      window.removeEventListener("sat:read-only-blocked", onWindow);
      clearTimeout(timer);
      clearInterval(clock);
    };
  }, []);

  return { viewAs, blocked, dismissBlocked: () => setBlocked(null) };
}

const ViewAsBanner: React.FC<{ viewAs: ViewAsState; blocked: string | null; onDismissBlocked: () => void }> = ({ viewAs, blocked, onDismissBlocked }) => {
  const [leaving, setLeaving] = useState(false);
  const minutes = Math.max(0, Math.ceil((Date.parse(viewAs.expiresAt) - Date.now()) / 60_000));
  const quit = async () => {
    setLeaving(true);
    try {
      await store.stopViewAs();
    } finally {
      setLeaving(false);
    }
  };
  return (
    <div className="border-b border-gold-500/50 bg-gold-100 text-navy-900">
      <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
        <Eye className="h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-[13px] leading-snug sm:text-[13.5px]">
          <strong className="font-bold">Mode consultation</strong> — vous voyez l'espace de <strong className="font-bold">{viewAs.targetName}</strong>{" "}
          <span className="whitespace-nowrap">(lecture seule)</span>
          <span className="hidden text-ink-600 sm:inline">
            {" "}
            · {ROLE_SPACE_LABELS[viewAs.targetRole] ?? viewAs.targetRole} · expire dans {minutes} min
          </span>
        </p>
        <Button size="sm" variant="primary" loading={leaving} onClick={quit} icon={<LogOut className="h-4 w-4" />}>
          Quitter
        </Button>
      </div>
      {blocked && (
        <div role="alert" className="flex items-center gap-2 border-t border-gold-500/40 bg-danger-500/10 px-4 py-2 text-[13px] font-semibold text-navy-900 sm:px-6 lg:px-8">
          <ShieldAlert className="h-4 w-4 shrink-0 text-danger-500" aria-hidden="true" />
          <span className="min-w-0 flex-1">{blocked}</span>
          <button type="button" onClick={onDismissBlocked} className="shrink-0 rounded-lg px-2 py-1 text-[12.5px] font-semibold text-navy-900 hover:bg-gold-50">
            Fermer
          </button>
        </div>
      )}
    </div>
  );
};

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  user,
  spaceLabel,
  menu,
  secondaryMenu,
  mobileTabs,
  activeId,
  onSelect,
  title,
  onLogout,
  onNavigateToPublic,
  topbarActions,
  drawerExtra,
  notifications = [],
  mobileOpen,
  onMobileOpenChange,
  children,
}) => {
  const [localOpen, setLocalOpen] = useState(false);
  const { viewAs, blocked, dismissBlocked } = useViewAsBanner();
  const [notifOpen, setNotifOpen] = useState(false);
  const drawerOpen = mobileOpen ?? localOpen;
  const setDrawerOpen = (open: boolean) => {
    if (onMobileOpenChange) onMobileOpenChange(open);
    else setLocalOpen(open);
  };

  // Dégradé « encore des entrées » du menu latéral
  const navRef = useRef<HTMLElement>(null);
  const [navMore, setNavMore] = useState(false);
  const updateNavFade = useCallback(() => {
    const n = navRef.current;
    if (n) setNavMore(n.scrollHeight - n.scrollTop - n.clientHeight > 6);
  }, []);
  useEffect(() => {
    updateNavFade();
    const n = navRef.current;
    if (!n || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(updateNavFade);
    ro.observe(n);
    return () => ro.disconnect();
  }, [updateNavFade, menu.length, secondaryMenu?.length]);

  const activeItem = [...menu, ...(secondaryMenu ?? [])].find((i) => isActive(i, activeId));
  const pageTitle = title ?? activeItem?.label ?? spaceLabel ?? "Tableau de bord";

  const select = (id: string) => {
    onSelect(id);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-ink-100 lg:flex">
      {/* ---------- Barre latérale (desktop) ---------- */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[264px] lg:shrink-0 lg:flex-col bg-navy-900">
        <div className="px-5 pb-3 pt-5">
          <button type="button" onClick={onNavigateToPublic} aria-label="SEN AURA TECH — retour au site public" className="rounded-lg focus-visible:outline-2 focus-visible:outline-gold-500">
            <BrandMark onDark />
          </button>
        </div>

        <div className="mx-4 flex flex-col items-center rounded-2xl bg-navy-800/60 px-4 py-4 text-center">
          <UserAvatar name={user.name} src={user.avatarUrl} size={56} className="ring-2 ring-gold-500/70" />
          <p className="mt-2.5 w-full truncate text-[15px] font-bold text-on-strong">{user.name}</p>
          <p className="mt-0.5 text-[12.5px] font-medium text-gold-400">{user.roleLabel}</p>
        </div>

        {/* Menu défilant sans barre visible ; un dégradé en bas signale qu'il reste des entrées */}
        <div className="relative mt-4 flex min-h-0 flex-1 flex-col">
          <nav
            ref={navRef}
            onScroll={updateNavFade}
            data-lenis-prevent
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Menu de l'espace"
          >
            <MenuList items={menu} activeId={activeId} onSelect={onSelect} onDark label="Navigation principale" />
            {secondaryMenu && secondaryMenu.length > 0 && (
              <div className="mt-4 border-t border-navy-700 pt-4">
                <MenuList items={secondaryMenu} activeId={activeId} onSelect={onSelect} onDark label="Raccourcis" />
              </div>
            )}
          </nav>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 flex h-12 items-end justify-center bg-gradient-to-t from-navy-900 to-transparent pb-1 transition-opacity duration-300 ${navMore ? "opacity-100" : "opacity-0"}`}
          >
            <ChevronDown className="h-4 w-4 text-gold-400 motion-safe:animate-bounce" />
          </div>
        </div>

        <div className="border-t border-navy-700 p-3">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium text-navy-100 transition-colors hover:bg-navy-800 hover:text-on-strong"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0 text-gold-400" />
            Se déconnecter
          </button>
        </div>
      </aside>

      {/* ---------- Menu mobile (Drawer) ---------- */}
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} side="left" title={<BrandMark />}>
        <div className="space-y-5">
          <div className="flex items-center gap-3 rounded-2xl bg-navy-900 p-4">
            <UserAvatar name={user.name} src={user.avatarUrl} size={48} className="ring-2 ring-gold-500/70" />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold text-on-strong">{user.name}</p>
              <p className="text-[12.5px] font-medium text-gold-400">{user.roleLabel}</p>
            </div>
          </div>
          {drawerExtra}
          <nav aria-label="Menu de l'espace">
            <MenuList items={menu} activeId={activeId} onSelect={select} onDark={false} label="Navigation principale" />
            {secondaryMenu && secondaryMenu.length > 0 && (
              <div className="mt-4 border-t border-ink-200 pt-4">
                <MenuList items={secondaryMenu} activeId={activeId} onSelect={select} onDark={false} label="Raccourcis" />
              </div>
            )}
          </nav>
          <div className="space-y-1 border-t border-ink-200 pt-4">
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onNavigateToPublic();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium text-navy-900 hover:bg-ink-100"
            >
              <Globe className="h-[18px] w-[18px] text-gold-600" />
              Retour au site public
            </button>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium text-navy-900 hover:bg-ink-100"
            >
              <LogOut className="h-[18px] w-[18px] text-gold-600" />
              Se déconnecter
            </button>
          </div>
        </div>
      </Drawer>

      {/* ---------- Notifications ---------- */}
      <Drawer open={notifOpen} onClose={() => setNotifOpen(false)} title="Notifications">
        <ActivityList items={notifications} empty={<EmptyState icon={<Bell className="h-5 w-5" />} title="Aucune notification" text="Vous serez averti ici des nouvelles demandes, commandes et messages." />} />
      </Drawer>

      {/* ---------- Colonne principale ---------- */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-ink-200 bg-white/95 backdrop-blur">
          {viewAs && <ViewAsBanner viewAs={viewAs} blocked={blocked} onDismissBlocked={dismissBlocked} />}
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Ouvrir le menu"
              aria-expanded={drawerOpen}
              className="-ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-navy-900 hover:bg-ink-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="hidden items-center gap-2 sm:flex">
                {spaceLabel && <p className="truncate text-[12px] font-semibold uppercase tracking-[0.08em] text-gold-700">{spaceLabel}</p>}
                <DemoModeBadge size="sm" />
              </div>
              <h1 className="truncate text-[17px] font-extrabold leading-tight text-navy-900 sm:text-[19px]">{pageTitle}</h1>
            </div>

            {topbarActions && <div className="hidden items-center gap-2 md:flex">{topbarActions}</div>}

            <button
              type="button"
              onClick={onNavigateToPublic}
              className="hidden h-10 items-center gap-2 rounded-full border border-ink-200 px-4 text-[13px] font-semibold text-navy-900 hover:bg-ink-100 sm:inline-flex"
            >
              <Globe className="h-4 w-4 text-gold-600" />
              <span className="hidden xl:inline">Voir le site</span>
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={notifications.length ? `Notifications (${notifications.length})` : "Notifications"}
              className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-navy-900 hover:bg-ink-100"
            >
              <Bell className="h-5 w-5" />
              {notifications.length > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-gold-500 ring-2 ring-white" />}
            </button>

            <UserAvatar name={user.name} src={user.avatarUrl} size={36} />
          </div>
        </header>

        <main
          key={viewAs ? `view-as-${viewAs.targetId}` : "own"}
          className={`mx-auto w-full max-w-[1400px] flex-1 space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-8 ${
            mobileTabs?.length ? "pb-[calc(84px+env(safe-area-inset-bottom))]" : ""
          }`}
        >
          {children}
        </main>
      </div>

      {mobileTabs && mobileTabs.length > 0 && (
        <MobileBottomBar tabs={mobileTabs} menu={menu} activeId={activeId} onSelect={select} onMore={() => setDrawerOpen(true)} moreOpen={drawerOpen} />
      )}
    </div>
  );
};

export default DashboardLayout;
