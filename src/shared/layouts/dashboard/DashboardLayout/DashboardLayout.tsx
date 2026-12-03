/** Gabarit commun des espaces connectés. */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, Globe, LogOut, Menu } from "lucide-react";
import { UserAvatar, ActivityList, EmptyState } from "@/shared/ui";
import { Drawer } from "@/shared/overlays/Dialog";
import { ThemeToggle } from "@/shared/components/ThemeToggle";
import { DemoModeBadge } from "@/shared/components/DemoModeBadge";
import { BrandMark, MenuList, MobileBottomBar, isActive } from "./navigation";
import { DashboardLayoutProps } from "./types";
import { ViewAsBanner, useViewAsBanner } from "./view-as";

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
          <button
            type="button"
            onClick={onNavigateToPublic}
            aria-label="SEN AURA TECH — retour au site public"
            className="rounded-lg focus-visible:outline-2 focus-visible:outline-gold-500"
          >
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
                <MenuList
                  items={secondaryMenu}
                  activeId={activeId}
                  onSelect={select}
                  onDark={false}
                  label="Raccourcis"
                />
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
        <ActivityList
          items={notifications}
          empty={
            <EmptyState
              icon={<Bell className="h-5 w-5" />}
              title="Aucune notification"
              text="Vous serez averti ici des nouvelles demandes, commandes et messages."
            />
          }
        />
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
                {spaceLabel && (
                  <p className="truncate text-[12px] font-semibold uppercase tracking-[0.08em] text-gold-700">
                    {spaceLabel}
                  </p>
                )}
                <DemoModeBadge size="sm" />
              </div>
              <h1 className="truncate text-[17px] font-extrabold leading-tight text-navy-900 sm:text-[19px]">
                {pageTitle}
              </h1>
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
              {notifications.length > 0 && (
                <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-gold-500 ring-2 ring-white" />
              )}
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
        <MobileBottomBar
          tabs={mobileTabs}
          menu={menu}
          activeId={activeId}
          onSelect={select}
          onMore={() => setDrawerOpen(true)}
          moreOpen={drawerOpen}
        />
      )}
    </div>
  );
};

export default DashboardLayout;
