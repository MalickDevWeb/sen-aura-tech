/**
 * Configuration Super Admin : brouillon local de la config système, enregistré via
 * saveSystemConfig. Les sections sont décrites dans settings/schema et rendues par
 * SettingsShell + SettingsSectionView.
 */
import React, { useRef, useState } from "react";
import { useCan } from "@/shared/shell";
import { Download, Info, RotateCcw, Upload } from "lucide-react";
import type { SystemConfig } from "@/config/system-config";
import { Badge, Button, ConfirmDialog } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import { SettingsShell, SaveBar } from "../settings/SettingsShell";
import { SettingsSectionView } from "../settings/SettingsSectionView";
import { SETTINGS_GROUPS, SETTINGS_SECTIONS } from "../settings/schema";
import { useSettingsDraft } from "./useSettingsDraft";
import { SettingsNavProvider, type SettingsTarget } from "../settings/SettingsNavContext";

interface SuperAdminSettingsManagerProps {
  onConfigSaved?: (config: SystemConfig) => void;
  /** Section ouverte au départ (id du schéma), éventuellement avec un onglet : « modulePages:academy » */
  initialSection?: string;
}

export const SuperAdminSettingsManager: React.FC<SuperAdminSettingsManagerProps> = ({
  onConfigSaved,
  initialSection,
}) => {
  const {
    saved,
    draft,
    setDraft,
    activeId,
    setActiveId,
    saving,
    feedback,
    setFeedback,
    resetOpen,
    setResetOpen,
    dirtyIds,
    dirty,
    update,
    handleSave,
    handleReset,
    handleExport,
    handleImport,
  } = useSettingsDraft(onConfigSaved, initialSection?.split(":")[0]);
  const fileRef = useRef<HTMLInputElement>(null);
  // Enregistrer, importer (à enregistrer ensuite), restaurer : PUT /api/admin/config (contenu.site × modifier)
  const canEdit = useCan("contenu.site", "modifier");
  // Onglet demandé par un bouton « Personnaliser » (section + onglet)
  const [tab, setTab] = useState<string | undefined>(() => initialSection?.split(":")[1]);
  const openTarget = (t: SettingsTarget) => {
    setTab(t.tab);
    setActiveId(t.section);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const section = SETTINGS_SECTIONS.find((s) => s.id === activeId) ?? SETTINGS_SECTIONS[0];
  const lastUpdate = new Date(saved.lastUpdated);

  return (
    <>
      <SettingsShell
        title="Configuration"
        description={
          <>
            Paramètres du site et de la plateforme. Dernier enregistrement le{" "}
            {formatDate(lastUpdate, { month: "long" }) || "—"}.
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm" icon={<Download className="h-4 w-4" />} onClick={handleExport}>
              Exporter
            </Button>
            {canEdit && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Upload className="h-4 w-4" />}
                  onClick={() => fileRef.current?.click()}
                >
                  Importer
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<RotateCcw className="h-4 w-4" />}
                  onClick={() => setResetOpen(true)}
                >
                  Valeurs par défaut
                </Button>
              </>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImport(f);
                e.target.value = "";
              }}
            />
          </>
        }
        notice={
          <p className="flex items-start gap-2.5 rounded-2xl border border-navy-100 bg-navy-50 px-4 py-3 text-[13px] text-navy-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Les paramètres enregistrés sont publiés sur le serveur et s'appliquent à tous les visiteurs.
          </p>
        }
        groups={SETTINGS_GROUPS}
        activeId={section.id}
        onSelect={(id) => openTarget({ section: id })}
        dirtyIds={dirtyIds}
        sectionBadge={
          section.id === "security" && draft.security.maintenanceMode ? (
            <Badge tone="danger">Maintenance active</Badge>
          ) : null
        }
        saveBar={
          canEdit && (
            <SaveBar
              dirty={dirty}
              saving={saving}
              feedback={feedback}
              onSave={handleSave}
              onDiscard={() => {
                setDraft(saved);
                setFeedback(null);
              }}
              idleText="Toutes les modifications sont enregistrées."
            />
          )
        }
      >
        <SettingsNavProvider open={openTarget}>
          <SettingsSectionView
            key={`${section.id}:${tab ?? ""}`}
            section={section}
            config={draft}
            onChange={update}
            initialTab={tab}
          />
        </SettingsNavProvider>
      </SettingsShell>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
        danger
        title="Restaurer les valeurs par défaut ?"
        message="Tous les paramètres (textes, contacts, commissions, moyens de paiement, vitrine…) reviendront aux valeurs d'origine. Pensez à exporter la configuration actuelle avant."
        confirmLabel="Restaurer"
      />
    </>
  );
};
