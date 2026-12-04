/**
 * Administration → Visuels du site (permission contenu.visuels) : photos et images animées (GIF, WebP) des cartes,
 * bannières et photos des pages. Remplacer ou retirer envoie l'ancien visuel dans les brouillons de la personne qui
 * agit ; seul l'ADMIN supprime définitivement un brouillon, avec son code PIN. Le serveur revérifie chaque action.
 */
import React, { useState } from "react";
import { SITE_VISUAL_SLOTS, type SiteVisualSlotDef } from "@/domains/contenu";
import type { VisualDraftDTO } from "@/services/api/contract/domains/site-visuals";
import { useCan, useIsSuperAdmin, useSiteVisuals } from "@/shared/shell";
import { Notice, Tabs } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { DraftsPanel } from "./DraftsPanel";
import { PurgeDialog } from "./PurgeDialog";
import { VisualSlotCard } from "./VisualSlotCard";
import { useVisualsAdmin } from "./useVisualsAdmin";

const GROUPS: { title: string; hint: string; match: (s: SiteVisualSlotDef) => boolean }[] = [
  {
    title: "Cartes des services",
    hint: "Accueil et page « Nos Services » — format 16:9, un GIF animé y fonctionne très bien.",
    match: (s) => s.key.startsWith("services.carte."),
  },
  {
    title: "Bannières des pages",
    hint: "Haut de chaque page — format 3:1 ; le texte de la bannière d'origine reste lu par Google.",
    match: (s) => s.key.startsWith("banniere."),
  },
  {
    title: "Photos des pages",
    hint: "Photos d'illustration — format 16:9.",
    match: (s) => !s.key.startsWith("services.carte.") && !s.key.startsWith("banniere."),
  },
];

type Section = "visuals" | "drafts";

export const AdminVisualsTab: React.FC = () => {
  const canEdit = useCan("contenu.visuels", "modifier");
  const isAdmin = useIsSuperAdmin();
  const published = useSiteVisuals();
  const admin = useVisualsAdmin();
  const [section, setSection] = useState<Section>("visuals");
  const [purging, setPurging] = useState<VisualDraftDTO | null>(null);

  return (
    <div className="space-y-5">
      <TabHeader
        title="Visuels du site"
        subtitle="Remplacez les photos et images animées (GIF) des cartes, bannières et pages. Rien n'est perdu : l'ancien visuel part dans vos brouillons."
        count={published.size || undefined}
      />
      <Tabs
        items={[
          { id: "visuals" as const, label: "Visuels" },
          { id: "drafts" as const, label: `Mes brouillons${admin.drafts.length ? ` (${admin.drafts.length})` : ""}` },
        ]}
        value={section}
        onChange={(id) => setSection(id as Section)}
      />
      {admin.flash && <Notice tone={admin.flash.tone}>{admin.flash.text}</Notice>}

      {section === "visuals" ? (
        GROUPS.map((g) => (
          <section key={g.title} aria-label={g.title} className="space-y-3">
            <div>
              <h3 className="text-[16px] font-bold text-navy-900">{g.title}</h3>
              <p className="text-[13px] text-ink-600">{g.hint}</p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {SITE_VISUAL_SLOTS.filter(g.match).map((slot) => (
                <li key={slot.key}>
                  <VisualSlotCard
                    slot={slot}
                    visual={published.get(slot.key)}
                    canEdit={canEdit}
                    busy={admin.busy === slot.key}
                    percent={admin.progress?.slot === slot.key ? admin.progress.percent : null}
                    onReplace={(file) => void admin.replace(slot.key, file)}
                    onRemove={() => void admin.remove(slot.key)}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <DraftsPanel
          drafts={admin.drafts}
          loading={admin.draftsLoading}
          error={admin.draftsError}
          onRetry={() => void admin.loadDrafts()}
          canEdit={canEdit}
          isAdmin={isAdmin}
          busy={admin.busy}
          onRestore={(d) => void admin.restore(d)}
          onPurge={setPurging}
        />
      )}

      <PurgeDialog draft={purging} onClose={() => setPurging(null)} onConfirm={admin.purge} />
    </div>
  );
};
