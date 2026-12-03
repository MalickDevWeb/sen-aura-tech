/** Menu mobile des espaces connectés (Drawer). */
import React from "react";
import { Globe, LogOut } from "lucide-react";
import { UserAvatar } from "@/shared/ui";
import { Drawer } from "@/shared/overlays/Dialog";
import { BrandMark, MenuList } from "./navigation";
import type { DashboardLayoutProps } from "./types";

type MobileMenuDrawerProps = Pick<
  DashboardLayoutProps,
  "user" | "menu" | "secondaryMenu" | "activeId" | "drawerExtra" | "onLogout" | "onNavigateToPublic"
> & {
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  select: (id: string) => void;
};

export const MobileMenuDrawer: React.FC<MobileMenuDrawerProps> = ({
  user,
  menu,
  secondaryMenu,
  activeId,
  drawerExtra,
  onLogout,
  onNavigateToPublic,
  drawerOpen,
  setDrawerOpen,
  select,
}) => (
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
);
