import React from "react";
import { SuperAdminSettingsManager } from "../SuperAdminSettingsManager";

/** Onglet « Paramètres » du Super Admin : la Configuration ne dépend d'aucune prop du tableau de bord. */
export const AdminSettingsTab: React.FC<object> = () => <SuperAdminSettingsManager />;
