/**
 * Session expirée en cours de route (une route protégée répond 401, voir `transport/index.ts`) : la fenêtre de
 * connexion s'ouvre SUR LA PAGE, avec le numéro déjà rempli ; ce qui était saisi reste à l'écran.
 * - Reconnecté → l'utilisateur termine son action là où il était.
 * - Fenêtre fermée sans se reconnecter → déconnexion locale : l'en-tête ne le montre plus connecté.
 * Une seule fenêtre par expiration, même si plusieurs requêtes reçoivent un 401 en même temps.
 */
import { useEffect, useRef, useState } from "react";
import { store } from "@/shared/state/store";
import { on } from "@/shared/shell";
import { useStableHandler } from "@/shared/hooks/useStableHandler";

export const SESSION_EXPIRED_EVENT = "sat:session-expired";
export const SESSION_EXPIRED_NOTICE =
  "Votre session a expiré. Reconnectez-vous avec votre code PIN : ce que vous avez saisi est conservé.";

/** Renvoie le message à afficher dans la fenêtre de connexion (ou `null`). */
export function useSessionExpiry(openAuthFromPage: () => void, authOpen: boolean): string | null {
  const [notice, setNotice] = useState<string | null>(null);
  const expired = useRef(false);
  const openAuth = useStableHandler(openAuthFromPage);

  useEffect(() => {
    const onExpired = () => {
      if (expired.current || !store.isLoggedIn) return;
      expired.current = true;
      setNotice(SESSION_EXPIRED_NOTICE);
      openAuth();
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    // Nouvelle connexion seulement : la relecture de la session au démarrage n'efface pas l'expiration
    const off = on("USER_LOGGED_IN", ({ restored }) => {
      if (restored) return;
      expired.current = false;
      setNotice(null);
    });
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
      off();
    };
  }, [openAuth]);

  useEffect(() => {
    if (authOpen || !expired.current) return;
    expired.current = false;
    setNotice(null);
    store.logout();
  }, [authOpen]);

  return notice;
}
