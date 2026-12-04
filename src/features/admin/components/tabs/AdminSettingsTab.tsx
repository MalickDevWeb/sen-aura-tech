import React, { useState } from "react";
import { Scale, SlidersHorizontal } from "lucide-react";
import { Tabs } from "@/shared/ui";
import { SuperAdminSettingsManager } from "../SuperAdminSettingsManager";
import { AdminScalesSection } from "../baremes/AdminScalesSection";
import { appStorage } from "@/shared/storage";
import { SETTINGS_OPEN_KEY } from "./AdminControlCenterTab";

type SettingsView = "config" | "baremes";

/**
 * Onglet « Paramètres » du Super Admin : configuration du site, et barèmes datés (taux, limites de retrait, TVA,
 * prix des formules). Ouvert depuis « Pilotage du site », il arrive directement sur la section demandée
 * (ex. textes des sections de l'accueil ; « baremes » ouvre les barèmes).
 */
export const AdminSettingsTab: React.FC<object> = () => {
  const [initialSection] = useState<string | undefined>(() => appStorage.session.take(SETTINGS_OPEN_KEY) || undefined);
  const [view, setView] = useState<SettingsView>(initialSection === "baremes" ? "baremes" : "config");
  return (
    <div className="space-y-5">
      <Tabs<SettingsView>
        items={[
          { id: "config", label: "Configuration du site", icon: <SlidersHorizontal className="h-4 w-4" /> },
          { id: "baremes", label: "Barèmes", icon: <Scale className="h-4 w-4" /> },
        ]}
        value={view}
        onChange={setView}
      />
      {view === "config" ? <SuperAdminSettingsManager initialSection={initialSection} /> : <AdminScalesSection />}
    </div>
  );
};
