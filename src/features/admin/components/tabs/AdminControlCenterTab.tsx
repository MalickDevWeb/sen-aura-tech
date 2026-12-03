/**
 * Pilotage du site (Super Admin) : tout ce qui s'allume ou s'éteint, au même endroit.
 *  - mode maintenance (avec confirmation) et message affiché aux visiteurs ;
 *  - services ouverts aux visiteurs (boutique, marketplace, academy, ambassadeurs, partenaires, devis, assistant IA…) ;
 *  - inscriptions ouvertes ;
 *  - sections de la page d'accueil (affichées ou non) + accès direct à l'édition des textes et des photos.
 * Chaque interrupteur enregistre immédiatement la configuration (publiée pour tous les visiteurs).
 */
import React, { useState } from "react";
import {
  Bot,
  Construction,
  ExternalLink,
  FileText,
  Flame,
  GraduationCap,
  Handshake,
  LayoutList,
  Pencil,
  Power,
  ShoppingBag,
  Store,
  UserPlus,
  Users,
} from "lucide-react";
import {
  getLastConfigSync,
  saveSystemConfig,
  useSystemConfig,
  type HomeSectionKey,
  type ModuleKey,
  type SystemConfig,
} from "@/config/system-config";
import { Badge, Button, Card, CardHeader, Dialog, Notice, Textarea } from "@/shared/ui";
import { longText, useValidatedForm, z } from "@/shared/validation";
import type { AdminDashboardProps } from "../../types";

/** Ouvre Paramètres sur une section précise (lu par AdminSettingsTab). */
export const SETTINGS_OPEN_KEY = "sat-settings-open";

const MODULES: { key: ModuleKey; label: string; text: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "boutique", label: "Boutique", text: "Catalogue de matériel, panier et commandes.", icon: ShoppingBag },
  {
    key: "marketplace",
    label: "Marketplace des pros",
    text: "Recherche et réservation de professionnels.",
    icon: Store,
  },
  {
    key: "academy",
    label: "Academy",
    text: "Catalogue de formations, inscriptions et certificats.",
    icon: GraduationCap,
  },
  {
    key: "ambassadeurs",
    label: "Programme ambassadeurs",
    text: "Page du programme, candidatures, cartes vérifiées.",
    icon: Users,
  },
  {
    key: "partenaires",
    label: "Partenaires & écosystème",
    text: "Page écosystème, candidatures et badges partenaires.",
    icon: Handshake,
  },
  {
    key: "weeklyApps",
    label: "1 Semaine = 1 App",
    text: "Programme des applications livrées chaque semaine.",
    icon: Flame,
  },
  {
    key: "quotes",
    label: "Demandes de devis",
    text: "Fermé : les boutons « Demander un devis » mènent à la page Contact.",
    icon: FileText,
  },
  { key: "aiAssistant", label: "Assistant IA", text: "Bouton et fenêtre de l'assistant.", icon: Bot },
];

const SECTIONS: { key: HomeSectionKey; label: string }[] = [
  { key: "services", label: "Nos pôles d'expertise" },
  { key: "about", label: "À quoi sert SEN AURA TECH ?" },
  { key: "steps", label: "Comment ça marche ?" },
  { key: "spaces", label: "Un espace pour chaque profil" },
  { key: "why", label: "Pourquoi nous choisir" },
  { key: "team", label: "Équipe dirigeante" },
  { key: "faq", label: "Questions fréquentes" },
  { key: "cta", label: "Bandeau final" },
];

const REGISTRATIONS: { key: keyof SystemConfig["security"]; label: string }[] = [
  { key: "allowClientRegistrations", label: "Clients" },
  { key: "allowProRegistrations", label: "Prestataires et vendeurs" },
  { key: "allowFormateurRegistrations", label: "Formateurs" },
  { key: "allowAmbassadorRegistrations", label: "Ambassadeurs" },
];

const messageSchema = z.object({ message: longText("Le message", { min: 10, max: 400 }) });

/** Interrupteur accessible (role="switch"). */
const Switch: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }> = ({
  checked,
  onChange,
  label,
  disabled,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 disabled:opacity-50 ${checked ? "bg-success-500" : "bg-ink-300"}`}
  >
    <span
      className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-card transition-all ${checked ? "left-6" : "left-1"}`}
    />
  </button>
);

export const AdminControlCenterTab: React.FC<AdminDashboardProps> = ({ setAdminTab }) => {
  const config = useSystemConfig();
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [confirmMaintenance, setConfirmMaintenance] = useState(false);
  const [message, setMessage] = useState(config.security.maintenanceMessage);
  const { errors, submit, clearError } = useValidatedForm(messageSchema);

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
    try {
      window.sessionStorage.setItem(SETTINGS_OPEN_KEY, sectionId);
    } catch {
      /* stockage indisponible : Paramètres s'ouvre sur la première section */
    }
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
      <Card className={maintenance ? "border-2 border-gold-500" : ""}>
        <div className="flex flex-wrap items-center gap-4">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${maintenance ? "bg-gold-500 text-navy-950" : "bg-success-500/10 text-success-500"}`}
          >
            {maintenance ? <Construction className="h-6 w-6" /> : <Power className="h-6 w-6" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-extrabold text-navy-900">
              {maintenance ? "Site en maintenance" : "Site en ligne"}
            </p>
            <p className="text-[13.5px] text-ink-600">
              {maintenance
                ? "Les visiteurs voient la page de maintenance. Les administrateurs gardent l'accès."
                : "Tous les visiteurs ont accès au site."}
            </p>
          </div>
          {maintenance ? (
            <Button variant="secondary" icon={<Power className="h-4 w-4" />} onClick={() => void setMaintenance(false)}>
              Remettre en ligne
            </Button>
          ) : (
            <Button
              variant="outline"
              icon={<Construction className="h-4 w-4" />}
              onClick={() => setConfirmMaintenance(true)}
            >
              Mettre en maintenance
            </Button>
          )}
        </div>
        <form
          onSubmit={saveMessage}
          noValidate
          className="mt-5 grid gap-3 border-t border-ink-100 pt-5 sm:grid-cols-[1fr_auto] sm:items-end"
        >
          <Textarea
            label="Message affiché aux visiteurs pendant la maintenance"
            name="message"
            rows={2}
            maxLength={400}
            value={message}
            error={errors.message}
            onChange={(e) => {
              setMessage(e.target.value);
              clearError("message");
            }}
          />
          <Button
            type="submit"
            variant="outline"
            disabled={message.trim() === config.security.maintenanceMessage.trim()}
          >
            Enregistrer le message
          </Button>
        </form>
      </Card>

      {/* Services */}
      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              Services ouverts aux visiteurs{" "}
              {closedCount > 0 && (
                <Badge tone="warning">
                  {closedCount} fermé{closedCount > 1 ? "s" : ""}
                </Badge>
              )}
            </span>
          }
        />
        <ul className="grid gap-3 md:grid-cols-2">
          {MODULES.map((m) => {
            const on = config.modules?.[m.key] !== false;
            const Icon = m.icon;
            return (
              <li
                key={m.key}
                className={`flex items-center gap-3 rounded-2xl border p-4 transition-colors ${on ? "border-ink-100 bg-white" : "border-dashed border-ink-300 bg-ink-50"}`}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${on ? "bg-gold-50 text-gold-700" : "bg-ink-100 text-ink-500"}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-[14.5px] font-bold text-navy-900">
                    {m.label} <Badge tone={on ? "success" : "neutral"}>{on ? "Ouvert" : "Fermé"}</Badge>
                  </span>
                  <span className="block text-[12.5px] text-ink-600">{m.text}</span>
                </span>
                <Switch
                  checked={on}
                  label={`${m.label} : ${on ? "ouvert" : "fermé"}`}
                  onChange={(v) => void setModule(m.key, v, m.label)}
                />
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Sections de l'accueil */}
        <Card>
          <CardHeader
            title="Sections de l'accueil"
            action={
              <Button
                size="sm"
                variant="ghost"
                icon={<Pencil className="h-4 w-4" />}
                onClick={() => openSettings("homeSections")}
              >
                Modifier les textes
              </Button>
            }
          />
          <ul className="divide-y divide-ink-100">
            {SECTIONS.map((s) => {
              const on = config.homeSections?.[s.key]?.enabled !== false;
              return (
                <li key={s.key} className="flex items-center justify-between gap-3 py-2.5">
                  <span className={`text-[14px] font-semibold ${on ? "text-navy-900" : "text-ink-400 line-through"}`}>
                    {s.label}
                  </span>
                  <Switch
                    checked={on}
                    label={`Section ${s.label} : ${on ? "affichée" : "masquée"}`}
                    onChange={(v) => void setSection(s.key, v, s.label)}
                  />
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-ink-100 pt-4">
            <Button
              size="sm"
              variant="outline"
              icon={<LayoutList className="h-4 w-4" />}
              onClick={() => openSettings("showcase")}
            >
              Photo, titre et chiffres du bandeau
            </Button>
            <Button
              size="sm"
              variant="outline"
              icon={<Users className="h-4 w-4" />}
              onClick={() => openSettings("leadership")}
            >
              Équipe (photos, textes)
            </Button>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-navy-900 hover:bg-ink-100"
            >
              Voir l'accueil <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </Card>

        {/* Inscriptions */}
        <Card>
          <CardHeader title="Inscriptions" />
          <p className="mb-2 text-[13px] text-ink-600">
            Une inscription fermée est refusée avec le message « Les inscriptions sont momentanément fermées ».
          </p>
          <ul className="divide-y divide-ink-100">
            {REGISTRATIONS.map((r) => {
              const on = config.security[r.key] !== false;
              return (
                <li key={String(r.key)} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="flex items-center gap-2 text-[14px] font-semibold text-navy-900">
                    <UserPlus className="h-4 w-4 text-gold-600" aria-hidden="true" /> {r.label}
                  </span>
                  <Switch
                    checked={on}
                    label={`Inscriptions ${r.label} : ${on ? "ouvertes" : "fermées"}`}
                    onChange={(v) => void setRegistration(r.key, v, r.label)}
                  />
                </li>
              );
            })}
          </ul>
          <div className="mt-4 border-t border-ink-100 pt-4">
            <Button
              size="sm"
              variant="ghost"
              icon={<Pencil className="h-4 w-4" />}
              onClick={() => openSettings("branding")}
            >
              Identité, logo et contacts
            </Button>
          </div>
        </Card>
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
