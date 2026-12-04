/**
 * Navigation interne de la Configuration : un bouton « Personnaliser » (sur un service) ou un lien « Autres réglages »
 * ouvre une autre section, et éventuellement l'un de ses onglets. Fourni par SuperAdminSettingsManager.
 */
import React, { createContext, useContext } from "react";

export interface SettingsTarget {
  section: string;
  tab?: string;
}

const SettingsNavContext = createContext<((target: SettingsTarget) => void) | null>(null);

export const SettingsNavProvider: React.FC<{ open: (target: SettingsTarget) => void; children: React.ReactNode }> = ({
  open,
  children,
}) => <SettingsNavContext.Provider value={open}>{children}</SettingsNavContext.Provider>;

/** `null` hors de la Configuration (les boutons de navigation ne s'affichent alors pas). */
export const useSettingsNav = () => useContext(SettingsNavContext);
