import { useEffect, useState } from "react";
import { CURRENCY_SWITCH_ENABLED } from "@/shared/state/SiteNavContext";
import { appStorage } from "@/shared/storage";

const CURRENCY_STORAGE_KEY = "sat-currency";

/** Devise d'affichage (FCFA / EUR), conservée dans le navigateur. */
export function useCurrencyPreference() {
  const [currency, setCurrencyState] = useState<"FCFA" | "EUR">("FCFA");
  // Devise choisie conservée après rechargement (lue après le montage : pas d'écart avec le rendu serveur)
  useEffect(() => {
    if (CURRENCY_SWITCH_ENABLED && appStorage.local.get(CURRENCY_STORAGE_KEY) === "EUR") setCurrencyState("EUR");
  }, []);
  const setCurrency = (c: "FCFA" | "EUR") => {
    setCurrencyState(c);
    appStorage.local.set(CURRENCY_STORAGE_KEY, c);
  };
  return { currency, setCurrency };
}
