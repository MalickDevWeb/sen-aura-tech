/** Pilotage du site : services ouverts ou fermés aux visiteurs. */
import React from "react";
import type { ModuleKey, SystemConfig } from "@/config/system-config";
import { SlidersHorizontal } from "lucide-react";
import { Badge, Button, Card, CardHeader } from "@/shared/ui";
import { MODULES } from "./constants";
import { Switch } from "./Switch";

interface ModulesCardProps {
  config: SystemConfig;
  closedCount: number;
  setModule: (key: ModuleKey, on: boolean, label: string) => Promise<void>;
  /** Ouvre Paramètres → Pages des services sur l'onglet du service */
  onCustomize?: (key: ModuleKey) => void;
  /** Membre de l'équipe sans contenu.site × modifier : interrupteurs désactivés */
  readOnly?: boolean;
}

/** Services sans page à personnaliser (devis → page Contact, assistant → fenêtre) : pas de bouton « Personnaliser ». */
const NO_PAGE = new Set<ModuleKey>(["quotes", "aiAssistant"]);

export const ModulesCard: React.FC<ModulesCardProps> = ({ config, closedCount, setModule, onCustomize, readOnly }) => (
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
            {onCustomize && !NO_PAGE.has(m.key) && (
              <Button
                size="sm"
                variant="ghost"
                icon={<SlidersHorizontal className="h-4 w-4" />}
                aria-label={`Personnaliser : ${m.label}`}
                title="Personnaliser"
                onClick={() => onCustomize(m.key)}
              />
            )}
            <Switch
              checked={on}
              disabled={readOnly}
              label={`${m.label} : ${on ? "ouvert" : "fermé"}`}
              onChange={(v) => void setModule(m.key, v, m.label)}
            />
          </li>
        );
      })}
    </ul>
  </Card>
);
