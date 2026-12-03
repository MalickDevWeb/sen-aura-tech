/** Gabarit commun des espaces connectés. */
import React, { useState } from "react";
import { Bell, Globe, Menu } from "lucide-react";
import { UserAvatar, ActivityList, EmptyState } from "@/shared/ui";
import { Drawer } from "@/shared/overlays/Dialog";
import { ThemeToggle } from "@/shared/components/ThemeToggle";
import { DemoModeBadge } from "@/shared/components/DemoModeBadge";
import { MobileBottomBar, isActive } from "./navigation";
import { DashboardLayoutProps } from "./types";
import { ViewAsBanner, useViewAsBanner } from "./view-as";
import { DesktopSidebar } from "./DesktopSidebar";
import { MobileMenuDrawer } from "./MobileMenuDrawer";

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

  const activeItem = [...menu, ...(secondaryMenu ?? [])].find((i) => isActive(i, activeId));
  const pageTitle = title ?? activeItem?.label ?? spaceLabel ?? "Tableau de bord";

  const select = (id: string) => {
    onSelect(id);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-ink-100 lg:flex">
      <DesktopSidebar
        user={user}
        menu={menu}
        secondaryMenu={secondaryMenu}
        activeId={activeId}
        onSelect={onSelect}
        onLogout={onLogout}
        onNavigateToPublic={onNavigateToPublic}
      />

      <MobileMenuDrawer
        user={user}
        menu={menu}
        secondaryMenu={secondaryMenu}
        activeId={activeId}
        drawerExtra={drawerExtra}
        onLogout={onLogout}
        onNavigateToPublic={onNavigateToPublic}
        drawerOpen={drawerOpen}
        setDrawerOpen={setDrawerOpen}
        select={select}
      />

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
