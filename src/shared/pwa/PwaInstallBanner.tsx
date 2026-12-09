"use client";

import React from "react";
import { Download, Smartphone, X } from "lucide-react";
import { usePwa } from "./PwaContext";

/** Bandeau discret d'installation de la PWA (au-dessus de la barre mobile, en bas à gauche sur ordinateur). */
export const PwaInstallBanner: React.FC = () => {
  const { shouldShowBanner, promptInstall, dismissBanner } = usePwa();

  if (!shouldShowBanner) return null;

  return (
    <aside
      aria-label="Installer l'application SEN AURA TECH"
      className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 lg:inset-x-auto lg:bottom-5 lg:left-5 lg:w-[360px]"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-navy-700 bg-navy-900 p-3.5 text-on-strong shadow-xl">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
          <Smartphone className="h-5 w-5" aria-hidden="true" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-bold text-on-strong">SEN AURA TECH</p>
          <p className="truncate text-[12px] text-navy-100">Installez l&apos;application sur votre appareil</p>
        </div>

        <button
          type="button"
          onClick={() => void promptInstall()}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-gold-500 px-3.5 text-[12.5px] font-bold text-navy-950 transition-colors hover:bg-gold-400"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Installer
        </button>

        <button
          type="button"
          onClick={dismissBanner}
          aria-label="Fermer la proposition d'installation"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-navy-200 transition-colors hover:bg-navy-800 hover:text-on-strong"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};
