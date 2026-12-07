export type Platform = "android" | "ios" | "ipados" | "windows" | "macos" | "linux" | "chromeos" | "unknown";
export type Browser = "chrome" | "safari" | "edge" | "samsung" | "firefox" | "other";

export interface EnvInfo {
  platform: Platform;
  browser: Browser;
  isStandalone: boolean;
  canInstall: boolean;
}

export function detectEnvironment(): EnvInfo {
  const ua = navigator.userAgent || "";
  const platform = (navigator as any).platform || "";
  const touch = navigator.maxTouchPoints || 0;
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as any).standalone === true;

  let os: Platform = "unknown";
  if (/android/i.test(ua)) os = "android";
  else if (/iPad/i.test(ua) || (platform === "MacIntel" && touch > 1)) os = "ipados";
  else if (/iPhone/i.test(ua)) os = "ios";
  else if (/CrOS/i.test(ua)) os = "chromeos";
  else if (/Win/i.test(platform)) os = "windows";
  else if (/Mac/i.test(platform)) os = "macos";
  else if (/Linux/i.test(platform)) os = "linux";

  let browser: Browser = "other";
  if (/Edg/i.test(ua)) browser = "edge";
  else if (/SamsungBrowser/i.test(ua)) browser = "samsung";
  else if (/Chrome/i.test(ua)) browser = "chrome";
  else if (/Safari/i.test(ua)) browser = "safari";
  else if (/Firefox/i.test(ua)) browser = "firefox";

  const canInstall = "BeforeInstallPromptEvent" in window || os === "ios" || os === "ipados";

  return { platform: os, browser, isStandalone, canInstall };
}
