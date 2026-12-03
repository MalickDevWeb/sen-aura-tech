/**
 * Script d'initialisation du thème — SANS hooks : importable par app/layout.tsx (composant serveur).
 * Exécuté dans <head> avant le rendu : choix mémorisé, sinon réglage de l'appareil.
 */
export const THEME_STORAGE_KEY = "sat-theme";

export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}})();`;
