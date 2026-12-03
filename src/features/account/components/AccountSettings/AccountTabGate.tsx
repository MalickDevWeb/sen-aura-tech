/** Onglet « Mon compte » sélectionné : l'écran partagé remplace les sections du rôle (même écran pour tous). */
import React from "react";
import { ACCOUNT_TAB } from "../../config/menus";
import { AccountSettingsTab } from "./AccountSettingsTab";

export const AccountTabGate: React.FC<{ activeTab: string; children: React.ReactNode }> = ({ activeTab, children }) =>
  activeTab === ACCOUNT_TAB ? <AccountSettingsTab /> : <>{children}</>;
