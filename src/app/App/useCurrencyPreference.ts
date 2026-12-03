import { useEffect, useState } from "react";
import { CURRENCY_SWITCH_ENABLED } from "@/shared/state/SiteNavContext";

const CURRENCY_STORAGE_KEY = "sat-currency";

/** Devise d'affichage (FCFA / EUR), conservée dans le navigateur. */
export function useCurrencyPreference() {
  const [currency, setCurrencyState] = useState<"FCFA" | "EUR">("FCFA");
  // Devise choisie conservée après rechargement (lue après le montage : pas d'écart avec le rendu serveur)
  useEffect(() => {
    try {
      if (CURRENCY_SWITCH_ENABLED && window.localStorage.getItem(CURRENCY_STORAGE_KEY) === "EUR")
        setCurrencyState("EUR");
    } catch {
      /* stockage indisponible */
    }
  }, []);
  const setCurrency = (c: "FCFA" | "EUR") => {
    setCurrencyState(c);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, c);
    } catch {
      /* stockage indisponible */
    }
  };
  return { currency, setCurrency };
}
