import React, { createContext, useContext } from "react";

/**
 * Services du « shell » privé fournis par App (via PrivateLayout) aux espaces connectés :
 * retour au site public, devise, assistant IA. Le DashboardLayout les consomme.
 */
export interface PrivateShellValue {
  onNavigateToPublic: () => void;
  currency: "FCFA" | "EUR";
  setCurrency: (c: "FCFA" | "EUR") => void;
  onOpenAiDrawer: () => void;
}

const PrivateShellContext = createContext<PrivateShellValue | null>(null);

export const PrivateShellProvider = PrivateShellContext.Provider;

/** null hors du PrivateLayout (ex. rendu isolé) : l'appelant prévoit un repli. */
export const usePrivateShell = () => useContext(PrivateShellContext);
