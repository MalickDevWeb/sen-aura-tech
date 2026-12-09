"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { appStorage } from "@/shared/storage";
import { detectEnvironment, type EnvInfo } from "./detect";

const DISMISS_STORAGE_KEY = "sat_pwa_dismissed_at";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type InstallOutcome = "accepted" | "dismissed" | "guide" | "unavailable";

export interface PwaContextValue {
  env: EnvInfo;
  isInstalled: boolean;
  canPrompt: boolean;
  canInstall: boolean;
  shouldShowBanner: boolean;
  isGuideOpen: boolean;
  promptInstall: () => Promise<InstallOutcome>;
  dismissBanner: () => void;
  openGuide: () => void;
  closeGuide: () => void;
}

const DEFAULT_ENV: EnvInfo = {
  platform: "unknown",
  browser: "other",
  isStandalone: false,
  canInstall: false,
};

const PwaContext = createContext<PwaContextValue>({
  env: DEFAULT_ENV,
  isInstalled: false,
  canPrompt: false,
  canInstall: false,
  shouldShowBanner: false,
  isGuideOpen: false,
  promptInstall: async () => "unavailable",
  dismissBanner: () => {},
  openGuide: () => {},
  closeGuide: () => {},
});

function isRecentlyDismissed(): boolean {
  const raw = appStorage.local.get(DISMISS_STORAGE_KEY);
  if (!raw) return false;
  const ts = Number(raw);
  return Number.isFinite(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS;
}

export const PwaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [env, setEnv] = useState<EnvInfo>(DEFAULT_ENV);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  useEffect(() => {
    const detected = detectEnvironment();
    setEnv(detected);
    setInstalled(detected.isStandalone);
    setDismissed(isRecentlyDismissed());

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Enregistrement silencieux : l'absence de SW ne bloque pas l'application.
      });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setIsGuideOpen(false);
    };

    const mq = window.matchMedia("(display-mode: standalone)");
    const onDisplayChange = (e: MediaQueryListEvent) => {
      if (e.matches) setInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    mq.addEventListener("change", onDisplayChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      mq.removeEventListener("change", onDisplayChange);
    };
  }, []);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
    appStorage.local.set(DISMISS_STORAGE_KEY, String(Date.now()));
  }, []);

  const openGuide = useCallback(() => setIsGuideOpen(true), []);
  const closeGuide = useCallback(() => setIsGuideOpen(false), []);

  const promptInstall = useCallback(async (): Promise<InstallOutcome> => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === "accepted") {
        setInstalled(true);
        return "accepted";
      }
      dismissBanner();
      return "dismissed";
    }

    if (env.platform === "ios" || env.platform === "ipados") {
      setIsGuideOpen(true);
      return "guide";
    }

    return "unavailable";
  }, [deferredPrompt, dismissBanner, env.platform]);

  const canPrompt = deferredPrompt !== null;
  const isIos = env.platform === "ios" || env.platform === "ipados";
  const canInstall = !installed && (canPrompt || isIos);
  const shouldShowBanner = canInstall && !dismissed;

  const value = useMemo<PwaContextValue>(
    () => ({
      env,
      isInstalled: installed,
      canPrompt,
      canInstall,
      shouldShowBanner,
      isGuideOpen,
      promptInstall,
      dismissBanner,
      openGuide,
      closeGuide,
    }),
    [
      env,
      installed,
      canPrompt,
      canInstall,
      shouldShowBanner,
      isGuideOpen,
      promptInstall,
      dismissBanner,
      openGuide,
      closeGuide,
    ],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
};

export function usePwa(): PwaContextValue {
  return useContext(PwaContext);
}
