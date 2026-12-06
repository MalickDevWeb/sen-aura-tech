/** Configuration Super Admin : brouillon, sections modifiées, enregistrement, restauration, export / import JSON. */
import { useEffect, useMemo, useState } from "react";
import {
  getLastConfigSync,
  DEFAULT_SYSTEM_CONFIG,
  loadSystemConfig,
  resetSystemConfigToDefaults,
  saveSystemConfig,
  useSystemConfig,
  type SystemConfig,
} from "@/config/system-config";
import type { SaveFeedback } from "../settings/SettingsShell";
import { SETTINGS_SECTIONS } from "../settings/schema";
import { differs, getAt } from "../settings/configPath";
import { configIssues } from "../settings/validation";

const SAVED_BY = "Super Admin";

export function useSettingsDraft(onConfigSaved?: (config: SystemConfig) => void, initialSection?: string) {
  const saved = useSystemConfig();
  const [draft, setDraft] = useState<SystemConfig>(saved);
  const [activeId, setActiveId] = useState(initialSection ?? SETTINGS_SECTIONS[0].id);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<SaveFeedback | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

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

  const handleReset = async () => {
    const defaults = resetSystemConfigToDefaults();
    setDraft(defaults);
    setResetOpen(false);
    onConfigSaved?.(defaults);
    // Comme l'enregistrement : succès annoncé seulement si le serveur a bien reçu les valeurs par défaut
    const synced = await getLastConfigSync();
    setFeedback(
      synced
        ? { tone: "success", text: "Valeurs par défaut restaurées et publiées." }
        : {
            tone: "error",
            text: "Valeurs par défaut restaurées sur cet appareil, mais pas sur le serveur : vérifiez votre connexion et votre session admin, puis réessayez.",
          },
    );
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

  return {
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
  };
}
