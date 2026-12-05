/** Pilotage du site : inscriptions ouvertes ou fermées par profil. */
import React from "react";
import { Pencil, UserPlus } from "lucide-react";
import type { SystemConfig } from "@/config/system-config";
import { Button, Card, CardHeader } from "@/shared/ui";
import { REGISTRATIONS } from "./constants";
import { Switch } from "./Switch";

interface RegistrationsCardProps {
  config: SystemConfig;
  setRegistration: (key: keyof SystemConfig["security"], on: boolean, label: string) => Promise<void>;
  openSettings: (sectionId: string) => void;
  /** Membre de l'équipe sans contenu.site × modifier : interrupteurs désactivés */
  readOnly?: boolean;
}

export const RegistrationsCard: React.FC<RegistrationsCardProps> = ({
  config,
  setRegistration,
  openSettings,
  readOnly,
}) => (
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
              disabled={readOnly}
              label={`Inscriptions ${r.label} : ${on ? "ouvertes" : "fermées"}`}
              onChange={(v) => void setRegistration(r.key, v, r.label)}
            />
          </li>
        );
      })}
    </ul>
    <div className="mt-4 border-t border-ink-100 pt-4">
      <Button size="sm" variant="ghost" icon={<Pencil className="h-4 w-4" />} onClick={() => openSettings("branding")}>
        Identité, logo et contacts
      </Button>
    </div>
  </Card>
);
