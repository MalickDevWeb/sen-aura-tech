/**
 * Verrou du défilement de la page pendant qu'une fenêtre (Dialog, Drawer) est ouverte.
 *
 * - `html` a `overflow-x: clip` (index.css) : un `overflow: hidden` posé seulement sur `body` ne remonte donc pas
 *   jusqu'à la page, qui continuait de défiler sous la fenêtre. On bloque `html` ET `body`.
 * - Le défilement doux (Lenis, ordinateur) est suspendu puis relancé.
 * - Compteur : deux fenêtres l'une sur l'autre ne relâchent la page qu'à la fermeture de la dernière.
 * - `scrollbar-gutter: stable` : la place de la barre de défilement est gardée, la page ne « saute » pas.
 */

type SmoothScroll = { stop: () => void; start: () => void };

let locks = 0;
let saved: { html: string; gutter: string; body: string } | null = null;

const smoothScroll = (): SmoothScroll | undefined => (window as unknown as { __lenis?: SmoothScroll }).__lenis;

export function lockPageScroll(): () => void {
  if (locks === 0) {
    const html = document.documentElement.style;
    saved = { html: html.overflow, gutter: html.scrollbarGutter, body: document.body.style.overflow };
    html.scrollbarGutter = "stable";
    html.overflow = "hidden";
    document.body.style.overflow = "hidden";
    smoothScroll()?.stop();
  }
  locks += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks = Math.max(0, locks - 1);
    if (locks > 0 || !saved) return;
    const html = document.documentElement.style;
    html.overflow = saved.html;
    html.scrollbarGutter = saved.gutter;
    document.body.style.overflow = saved.body;
    saved = null;
    smoothScroll()?.start();
  };
}
