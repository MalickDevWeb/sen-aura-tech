/** Bouton WhatsApp flottant (bas droite), présent sur tout le site public. */
import React, { useEffect, useState } from "react";
import { useSystemConfig } from "@/config/system-config";
import { welcomeWhatsAppLink } from "@/services/notifications/contact";

/** Écart de défilement (px) au-delà duquel le sens compte : évite le clignotement sur un petit mouvement. */
const SEUIL = 12;

/**
 * Sur mobile, le bouton se cache quand on descend (il couvrait « Réserver », « Ajouter au panier »… des fiches)
 * et revient dès qu'on remonte ou en haut de page. Sur grand écran, il reste toujours visible.
 */
function useHiddenWhileScrollingDown(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < SEUIL) return;
      setHidden(y > last && y > 120);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}

export const WhatsAppFab: React.FC = () => {
  const href = welcomeWhatsAppLink(useSystemConfig().contacts?.whatsapp || "");
  const hidden = useHiddenWhileScrollingDown();
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Discuter sur WhatsApp"
      data-hidden={hidden || undefined}
      className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-30 flex h-12 w-12 items-center justify-center rounded-full bg-whatsapp text-on-strong shadow-raised transition-transform duration-300 hover:scale-105 data-[hidden]:max-lg:pointer-events-none data-[hidden]:max-lg:translate-x-[calc(100%+2rem)] lg:bottom-5 lg:right-5 lg:h-14 lg:w-14"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 lg:h-7 lg:w-7" fill="currentColor" aria-hidden="true">
        <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.45 9.45 0 0 1-4.82-1.32l-.35-.21-3.58.94.96-3.49-.23-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.22 4.25-9.47 9.48-9.47a9.4 9.4 0 0 1 6.7 2.78 9.4 9.4 0 0 1 2.77 6.7c0 5.23-4.25 9.47-9.47 9.47zm8.06-17.53A11.33 11.33 0 0 0 12.04.63C5.76.63.65 5.74.65 12.02c0 2 .52 3.96 1.52 5.69L.55 23.6l6.04-1.58a11.36 11.36 0 0 0 5.44 1.39h.01c6.28 0 11.39-5.11 11.39-11.39 0-3.04-1.18-5.9-3.33-8.05z" />
      </svg>
    </a>
  );
};
