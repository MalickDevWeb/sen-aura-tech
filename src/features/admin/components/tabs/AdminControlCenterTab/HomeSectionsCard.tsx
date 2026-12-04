/** Pilotage du site : sections de l'accueil affichées ou masquées, accès à l'édition des textes. */
import React from "react";
import { ExternalLink, LayoutList, Pencil, Users } from "lucide-react";
import type { HomeSectionKey, SystemConfig } from "@/config/system-config";
import { Button, Card, CardHeader } from "@/shared/ui";
import { SECTIONS } from "./constants";
import { Switch } from "./Switch";

interface HomeSectionsCardProps {
  config: SystemConfig;
  setSection: (key: HomeSectionKey, on: boolean, label: string) => Promise<void>;
  openSettings: (sectionId: string) => void;
  /** Membre de l'équipe sans contenu.site × modifier : interrupteurs désactivés */
  readOnly?: boolean;
}

export const HomeSectionsCard: React.FC<HomeSectionsCardProps> = ({ config, setSection, openSettings, readOnly }) => (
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
              disabled={readOnly}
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
);
