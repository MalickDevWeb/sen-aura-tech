/** Barre latérale marine des espaces connectés (desktop). */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut } from "lucide-react";
import { UserAvatar } from "@/shared/ui";
import { BrandMark, MenuList } from "./navigation";
import type { DashboardLayoutProps } from "./types";

type DesktopSidebarProps = Pick<
  DashboardLayoutProps,
  "user" | "menu" | "secondaryMenu" | "activeId" | "onSelect" | "onLogout" | "onNavigateToPublic"
>;

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  user,
  menu,
  secondaryMenu,
  activeId,
  onSelect,
  onLogout,
  onNavigateToPublic,
}) => {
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

  return (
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
  );
};
