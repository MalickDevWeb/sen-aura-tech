/**
 * Thème clair / sombre.
 * - Le thème est porté par <html data-theme="light|dark"> (variables dans styles/tokens.css et styles/theme-dark.css).
 * - Le premier affichage est réglé AVANT le rendu par THEME_INIT_SCRIPT (app/layout.tsx) : choix mémorisé,
 *   sinon réglage de l'appareil — pas de clignotement.
 */
import { useEffect, useState } from "react";
import { THEME_STORAGE_KEY as STORAGE_KEY } from "./theme-script";

export type Theme = "light" | "dark";
const EVENT = "sat-theme-change";


export function getTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {}
  window.dispatchEvent(new CustomEvent<Theme>(EVENT, { detail: theme }));
}

/** Thème courant + bascule ; se synchronise entre composants et onglets. */
export function useTheme(): [Theme, () => void] {
  const [theme, setState] = useState<Theme>("light");
  useEffect(() => {
    setState(getTheme());
    const onChange = () => setState(getTheme());
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && (e.newValue === "light" || e.newValue === "dark")) {
        document.documentElement.setAttribute("data-theme", e.newValue);
        setState(e.newValue);
      }
    };
    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return [theme, () => setTheme(getTheme() === "dark" ? "light" : "dark")];
}
