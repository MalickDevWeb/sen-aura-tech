import React, { useState } from "react";
import { SuperAdminSettingsManager } from "../SuperAdminSettingsManager";
import { appStorage } from "@/shared/storage";
import { SETTINGS_OPEN_KEY } from "./AdminControlCenterTab";

/**
 * Onglet « Paramètres » du Super Admin. Ouvert depuis « Pilotage du site », il arrive directement
 * sur la section demandée (ex. textes des sections de l'accueil).
 */
export const AdminSettingsTab: React.FC<object> = () => {
  const [initialSection] = useState<string | undefined>(() => appStorage.session.take(SETTINGS_OPEN_KEY) || undefined);
  return <SuperAdminSettingsManager initialSection={initialSection} />;
};
