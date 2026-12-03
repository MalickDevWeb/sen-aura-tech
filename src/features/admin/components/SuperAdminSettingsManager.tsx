/**
 * Configuration Super Admin : brouillon local de la config système, enregistré via
 * saveSystemConfig. Les sections sont décrites dans settings/schema et rendues par
 * SettingsShell + SettingsSectionView.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Download, Info, RotateCcw, Upload } from "lucide-react";
import {
  getLastConfigSync,
  DEFAULT_SYSTEM_CONFIG,
  loadSystemConfig,
  resetSystemConfigToDefaults,
  saveSystemConfig,
  useSystemConfig,
  type SystemConfig,
} from "@/config/system-config";
import { Badge, Button, ConfirmDialog } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import { SettingsShell, SaveBar, type SaveFeedback } from "./settings/SettingsShell";
import { SettingsSectionView } from "./settings/SettingsSectionView";
import { SETTINGS_GROUPS, SETTINGS_SECTIONS } from "./settings/schema";
import { differs, getAt } from "./settings/configPath";
import { configIssues } from "./settings/validation";

interface SuperAdminSettingsManagerProps {
  onConfigSaved?: (config: SystemConfig) => void;
  /** Section ouverte au départ (id du schéma) */
  initialSection?: string;
}

const SAVED_BY = "Super Admin";

export const SuperAdminSettingsManager: React.FC<SuperAdminSettingsManagerProps> = ({
  onConfigSaved,
  initialSection,
}) => {
  const saved = useSystemConfig();
  const [draft, setDraft] = useState<SystemConfig>(saved);
  const [activeId, setActiveId] = useState(initialSection ?? SETTINGS_SECTIONS[0].id);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<SaveFeedback | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const dirtyIds = useMemo(
    () =>
      new Set(
        SETTINGS_SECTIONS.filter((s) => s.roots.some((r) => differs(getAt(draft, r), getAt(saved, r)))).map(
          (s) => s.id,
        ),
      ),
    [draft, saved],
  );
  const dirty = dirtyIds.size > 0;

  // Prévient la perte de modifications à la fermeture de l'onglet
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = (next: SystemConfig) => {
    setDraft(next);
    if (feedback?.tone !== "info") setFeedback(null);
  };

  const persist = (next: SystemConfig, by: string): SystemConfig | null => {
    const result = saveSystemConfig(next, by);
    // saveSystemConfig ne signale pas l'échec d'écriture : on relit pour vérifier.
    return loadSystemConfig().lastUpdated === result.lastUpdated ? result : null;
  };

  const handleSave = async () => {
    // Même règles que le serveur (siteConfigSchema + règle de chaque champ) : rien n'est envoyé si invalide.
    const issues = configIssues(draft, SETTINGS_SECTIONS);
    if (issues.length) {
      const first = issues[0];
      if (first.sectionId) setActiveId(first.sectionId);
      setFeedback({
        tone: "error",
        text: `${issues.length} champ${issues.length > 1 ? "s" : ""} à corriger avant d'enregistrer — ${first.label} : ${first.message}`,
      });
      return;
    }
    setSaving(true);
    try {
      const result = persist(draft, SAVED_BY);
      if (!result) throw new Error();
      setDraft(result);
      onConfigSaved?.(result);
      // Le serveur rend le réglage visible par tous les visiteurs
      const synced = await getLastConfigSync();
      const time = new Date(result.lastUpdated).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      setFeedback(
        synced
          ? { tone: "success", text: `Enregistré et publié à ${time}.` }
          : {
              tone: "error",
              text: "Enregistré sur cet appareil, mais pas sur le serveur : vérifiez votre connexion et votre session admin, puis réessayez.",
            },
      );
    } catch {
      setFeedback({ tone: "error", text: "Échec de l'enregistrement." });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    const defaults = resetSystemConfigToDefaults();
    setDraft(defaults);
    setResetOpen(false);
    onConfigSaved?.(defaults);
    setFeedback({ tone: "success", text: "Valeurs par défaut restaurées." });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `senaura_config_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed?.branding || !parsed?.commissions || !parsed?.paymentGateways) throw new Error("format");
        const next = { ...DEFAULT_SYSTEM_CONFIG, ...parsed };
        const issues = configIssues(next, SETTINGS_SECTIONS);
        setDraft(next);
        setFeedback(
          issues.length
            ? {
                tone: "error",
                text: `Fichier importé avec ${issues.length} valeur(s) refusée(s) — ${issues[0].label} : ${issues[0].message}. Corrigez avant d'enregistrer.`,
              }
            : { tone: "info", text: "Fichier importé : vérifiez les sections puis enregistrez." },
        );
      } catch {
        setFeedback({ tone: "error", text: "Fichier invalide : ce n'est pas une configuration SEN AURA TECH." });
      }
    };
    reader.readAsText(file);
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
        onSelect={setActiveId}
        dirtyIds={dirtyIds}
        sectionBadge={
          section.id === "security" && draft.security.maintenanceMode ? (
            <Badge tone="danger">Maintenance active</Badge>
          ) : null
        }
        saveBar={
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
        }
      >
        <SettingsSectionView key={section.id} section={section} config={draft} onChange={update} />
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
