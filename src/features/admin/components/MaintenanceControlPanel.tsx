import React, { useState } from "react";
import { getSession, sessionActions } from "@/shared/shell";
import { LayoutDashboard, LogOut, ShieldCheck } from "lucide-react";
import {
  getLastConfigSync,
  loadSystemConfig,
  saveSystemConfig,
  useSystemConfig,
  type SystemConfig,
} from "@/config/system-config";
import { Badge, Button, Card, Textarea } from "@/shared/ui";
import { DateTimeInput, Switch } from "./settings/SettingsFields";
import { SaveBar, type SaveFeedback } from "./settings/SettingsShell";
import { MaintenanceFrame, formatReopenDate } from "@/shared/components/MaintenancePage";
import { siteConfigSchema } from "@/services/api/contract/domains/admin";
import { longText, useValidatedForm, z } from "@/shared/validation";

/** Règles du panneau (mêmes briques que siteConfigSchema, revalidé ensuite sur la config complète). */
const maintenanceSchema = z.object({
  maintenanceMode: z.boolean(),
  maintenanceMessage: longText("Le message", { min: 0, max: 600, required: false }),
  estimatedReopenDate: z.union([
    z.literal(""),
    z.string().refine((v) => !Number.isNaN(Date.parse(v)), "La date de réouverture n'est pas valide."),
  ]),
});

interface MaintenanceControlPanelProps {
  onExitToSite: () => void;
}

type SecurityDraft = Pick<SystemConfig["security"], "maintenanceMode" | "maintenanceMessage" | "estimatedReopenDate">;

const pick = (c: SystemConfig): SecurityDraft => ({
  maintenanceMode: c.security.maintenanceMode,
  maintenanceMessage: c.security.maintenanceMessage,
  estimatedReopenDate: c.security.estimatedReopenDate,
});

/** Panneau minimal (accès /maintenance_sat) : activer la maintenance, message et date de réouverture. */
export const MaintenanceControlPanel: React.FC<MaintenanceControlPanelProps> = ({ onExitToSite }) => {
  const saved = useSystemConfig();
  const [draft, setDraft] = useState<SecurityDraft>(() => pick(saved));
  const [feedback, setFeedback] = useState<SaveFeedback | null>(null);
  const form = useValidatedForm(maintenanceSchema);

  const dirty = JSON.stringify(draft) !== JSON.stringify(pick(saved));
  const patch = (p: Partial<SecurityDraft>) => {
    setDraft((d) => ({ ...d, ...p }));
    setFeedback(null);
  };

  const handleSave = async () => {
    const ok = await form.submit({ ...draft, estimatedReopenDate: draft.estimatedReopenDate || "" }, () => undefined);
    if (!ok) return setFeedback({ tone: "error", text: "Corrigez les champs signalés avant de publier." });
    const current = loadSystemConfig();
    const next = { ...current, security: { ...current.security, ...draft } };
    if (!siteConfigSchema.safeParse(next).success)
      return setFeedback({
        tone: "error",
        text: "Configuration refusée : un texte contient des caractères non autorisés.",
      });
    saveSystemConfig(next, "Super Admin (panneau maintenance)");
    const synced = await getLastConfigSync();
    setFeedback(
      synced
        ? { tone: "success", text: "Réglages publiés : ils s'appliquent à tous les visiteurs." }
        : { tone: "error", text: "Échec de la publication sur le serveur. Vérifiez votre session admin et réessayez." },
    );
  };

  const user = getSession().user;
  const reopen = formatReopenDate(draft.estimatedReopenDate);

  return (
    <MaintenanceFrame>
      <div className="space-y-4">
        <Card padding="lg">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-display text-[22px] font-extrabold text-navy-900">Contrôle de la maintenance</h1>
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-600">
                <ShieldCheck className="h-4 w-4 text-success-500" aria-hidden="true" />
                {user?.fullName || "Administrateur"}
                {user?.phone ? ` · ${user.phone}` : ""}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<LogOut className="h-4 w-4" />}
              onClick={() => {
                sessionActions.logout();
                onExitToSite();
              }}
            >
              Déconnexion
            </Button>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-ink-100 bg-ink-50 p-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[15px] font-bold text-navy-900">Mode maintenance</p>
                {draft.maintenanceMode ? (
                  <Badge tone="danger">Actif</Badge>
                ) : (
                  <Badge tone="success">Site en ligne</Badge>
                )}
              </div>
              <p className="mt-0.5 text-[13px] text-ink-600">
                {draft.maintenanceMode
                  ? "Les visiteurs voient la page de maintenance ; les administrateurs gardent l'accès."
                  : "Le site est accessible normalement."}
              </p>
            </div>
            <Switch
              label="Mode maintenance"
              checked={draft.maintenanceMode}
              onChange={(v) => patch({ maintenanceMode: v })}
            />
          </div>

          <div className="mt-5 space-y-4">
            <Textarea
              name="maintenanceMessage"
              label="Message affiché aux visiteurs"
              rows={3}
              maxLength={600}
              value={draft.maintenanceMessage}
              error={form.errors.maintenanceMessage || undefined}
              onChange={(e) => {
                patch({ maintenanceMessage: e.target.value });
                form.clearError("maintenanceMessage");
              }}
            />
            <DateTimeInput
              label="Réouverture prévue"
              hint={
                form.errors.estimatedReopenDate ||
                (reopen ? `Affiché : ${reopen}` : "Aucune date : la page n'affichera pas de date de réouverture.")
              }
              value={draft.estimatedReopenDate}
              onChange={(iso) => patch({ estimatedReopenDate: iso })}
            />
          </div>
        </Card>

        <SaveBar dirty={dirty} feedback={feedback} onSave={handleSave} onDiscard={() => setDraft(pick(saved))} />

        <div className="flex justify-center">
          <Button variant="outline" icon={<LayoutDashboard className="h-4 w-4" />} onClick={onExitToSite}>
            Ouvrir le tableau de bord
          </Button>
        </div>
      </div>
    </MaintenanceFrame>
  );
};
