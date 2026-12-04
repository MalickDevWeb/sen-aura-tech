/**
 * Pilotage du site (Super Admin) : tout ce qui s'allume ou s'éteint, au même endroit.
 *  - mode maintenance (avec confirmation) et message affiché aux visiteurs ;
 *  - services ouverts aux visiteurs (boutique, marketplace, academy, ambassadeurs, partenaires, devis, assistant IA…) ;
 *  - inscriptions ouvertes ;
 *  - sections de la page d'accueil (affichées ou non) + accès direct à l'édition des textes et des photos.
 * Chaque interrupteur enregistre immédiatement la configuration (publiée pour tous les visiteurs).
 */
import React, { useState } from "react";
import { useCan } from "@/shared/shell";
import { Construction } from "lucide-react";
import {
  getLastConfigSync,
  saveSystemConfig,
  useSystemConfig,
  type HomeSectionKey,
  type ModuleKey,
  type SystemConfig,
} from "@/config/system-config";
import { Button, Dialog, Notice } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import type { AdminDashboardProps } from "../../../types";
import { MODULES, SETTINGS_OPEN_KEY, messageSchema } from "./constants";
import { HomeSectionsCard } from "./HomeSectionsCard";
import { MaintenanceCard } from "./MaintenanceCard";
import { ModulesCard } from "./ModulesCard";
import { RegistrationsCard } from "./RegistrationsCard";
import { appStorage } from "@/shared/storage";

export const AdminControlCenterTab: React.FC<AdminDashboardProps> = ({ setAdminTab }) => {
  const config = useSystemConfig();
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [confirmMaintenance, setConfirmMaintenance] = useState(false);
  const [message, setMessage] = useState(config.security.maintenanceMessage);
  const { errors, submit, clearError } = useValidatedForm(messageSchema);
  // Chaque interrupteur enregistre la configuration (PUT /api/admin/config : contenu.site × modifier)
  const readOnly = !useCan("contenu.site", "modifier");

  /** Enregistre une modification et confirme sa publication (ou signale l'échec). */
  const apply = async (next: SystemConfig, done: string) => {
    saveSystemConfig(next, "Super Admin");
    const ok = await getLastConfigSync();
    setNotice(
      ok
        ? { tone: "success", text: `${done} Enregistré pour tous les visiteurs.` }
        : { tone: "error", text: "Enregistré sur cet appareil seulement : le serveur n'a pas répondu. Réessayez." },
    );
  };

  const setModule = (key: ModuleKey, on: boolean, label: string) =>
    apply(
      { ...config, modules: { ...config.modules, [key]: on } },
      `${label} ${on ? "ouvert" : "fermé"} aux visiteurs.`,
    );
  const setSection = (key: HomeSectionKey, on: boolean, label: string) =>
    apply(
      { ...config, homeSections: { ...config.homeSections, [key]: { ...config.homeSections[key], enabled: on } } },
      `Section « ${label} » ${on ? "affichée" : "masquée"}.`,
    );
  const setRegistration = (key: keyof SystemConfig["security"], on: boolean, label: string) =>
    apply(
      { ...config, security: { ...config.security, [key]: on } },
      `Inscriptions ${label.toLowerCase()} ${on ? "ouvertes" : "fermées"}.`,
    );
  const setMaintenance = (on: boolean) =>
    apply(
      { ...config, security: { ...config.security, maintenanceMode: on } },
      on ? "Site en maintenance." : "Site de nouveau en ligne.",
    );

  const saveMessage = (e: React.FormEvent) => {
    e.preventDefault();
    void submit({ message }, (data) =>
      apply(
        { ...config, security: { ...config.security, maintenanceMessage: data.message } },
        "Message de maintenance mis à jour.",
      ),
    );
  };

  const openSettings = (sectionId: string) => {
    // Stockage indisponible : Paramètres s'ouvre simplement sur la première section
    appStorage.session.set(SETTINGS_OPEN_KEY, sectionId);
    setAdminTab?.("settings");
  };

  const maintenance = config.security.maintenanceMode;
  const closedCount = MODULES.filter((m) => config.modules?.[m.key] === false).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-[24px] font-extrabold text-navy-900">Pilotage du site</h2>
        <p className="mt-1 text-[14px] text-ink-600">
          Ouvrez ou fermez chaque service, mettez le site en maintenance et choisissez les sections de l'accueil. Chaque
          changement est publié immédiatement.
        </p>
      </div>

      {notice && (
        <Notice tone={notice.tone} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      {/* Maintenance */}
      <MaintenanceCard
        maintenance={maintenance}
        savedMessage={config.security.maintenanceMessage}
        message={message}
        setMessage={setMessage}
        errors={errors}
        clearError={clearError}
        saveMessage={saveMessage}
        setMaintenance={setMaintenance}
        setConfirmMaintenance={setConfirmMaintenance}
        readOnly={readOnly}
      />

      {/* Services */}
      <ModulesCard
        config={config}
        closedCount={closedCount}
        setModule={setModule}
        onCustomize={(key) => openSettings(`modulePages:${key}`)}
        readOnly={readOnly}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Sections de l'accueil */}
        <HomeSectionsCard config={config} setSection={setSection} openSettings={openSettings} readOnly={readOnly} />

        {/* Inscriptions */}
        <RegistrationsCard
          config={config}
          setRegistration={setRegistration}
          openSettings={openSettings}
          readOnly={readOnly}
        />
      </div>

      <Dialog
        open={confirmMaintenance}
        onClose={() => setConfirmMaintenance(false)}
        size="sm"
        title="Mettre le site en maintenance ?"
        description="Les visiteurs verront la page de maintenance jusqu'à la remise en ligne. Les administrateurs gardent l'accès."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmMaintenance(false)}>
              Annuler
            </Button>
            <Button
              variant="secondary"
              icon={<Construction className="h-4 w-4" />}
              onClick={() => {
                setConfirmMaintenance(false);
                void setMaintenance(true);
              }}
            >
              Confirmer
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-ink-700">Message affiché : « {config.security.maintenanceMessage} »</p>
      </Dialog>
    </div>
  );
};
