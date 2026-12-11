import React, { useState } from "react";
import { KeyRound, Scale, SlidersHorizontal } from "lucide-react";
import { useAllowed, type RightSpec } from "@/shared/shell";
import { Tabs } from "@/shared/ui";
import { SuperAdminSettingsManager } from "../SuperAdminSettingsManager";
import { AdminScalesSection } from "../baremes/AdminScalesSection";
import { appStorage } from "@/shared/storage";
import { SETTINGS_OPEN_KEY } from "./AdminControlCenterTab";
import { IntegrationsSection } from "../settings/IntegrationsSection";

type SettingsView = "config" | "baremes" | "integrations";

/** Barèmes : ressources réservées (academy, ambassadeurs, partenaires, paiements, documents, abonnements). */
const VIEWS: { id: SettingsView; label: string; icon: React.ReactNode; need?: RightSpec }[] = [
  { id: "config", label: "Configuration du site", icon: <SlidersHorizontal className="h-4 w-4" /> },
  { id: "integrations", label: "Intégrations & clés API", icon: <KeyRound className="h-4 w-4" />, need: "superAdmin" },
  { id: "baremes", label: "Barèmes", icon: <Scale className="h-4 w-4" />, need: "superAdmin" },
];

/**
 * Onglet « Paramètres » du Super Admin : configuration du site, et barèmes datés (taux, limites de retrait, TVA,
 * prix des formules). Ouvert depuis « Pilotage du site », il arrive directement sur la section demandée
 * (ex. textes des sections de l'accueil ; « baremes » ouvre les barèmes).
 */
export const AdminSettingsTab: React.FC<object> = () => {
  const [initialSection] = useState<string | undefined>(() => appStorage.session.take(SETTINGS_OPEN_KEY) || undefined);
  const [chosen, setView] = useState<SettingsView>(
    initialSection === "baremes" || initialSection === "integrations" ? initialSection : "config",
  );
  const views = useAllowed(VIEWS);
  const view = views.some((v) => v.id === chosen) ? chosen : "config";
  return (
    <div className="space-y-5">
      {views.length > 1 && <Tabs<SettingsView> items={views} value={view} onChange={setView} />}
      {view === "config" ? (
        <SuperAdminSettingsManager initialSection={initialSection} />
      ) : view === "baremes" ? (
        <AdminScalesSection />
      ) : (
        <IntegrationsSection />
      )}
    </div>
  );
};
