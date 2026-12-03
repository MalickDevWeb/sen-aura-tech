import React from "react";
import { Briefcase } from "lucide-react";
import { PartnerBadgeCard } from "../PartnerBadgeCard";
import { Card, CardHeader, EmptyState, Notice, StatusBadge } from "@/shared/ui";
import type { PartnerSection } from "./labels";
import { PartnerPayouts } from "./PartnerPayouts";
import { PartnerProjectsCard } from "./PartnerProjectsCard";
import { PartnerStats } from "./PartnerStats";
import { usePartnerSpace } from "./usePartnerSpace";

/**
 * Espace partenaire : SES projets, commissions et retraits (cloisonné par le serveur).
 * À placer dans le tableau de bord d'un compte relié à une fiche partenaire (GET /api/partners/me).
 * `section` : partie affichée par l'Espace Partenaire (menu) ; sans valeur, tout est affiché sur une page.
 * `onNavigate` : liens « Voir tout » vers une autre section.
 */
export const PartnerSpacePanel: React.FC<{
  section?: PartnerSection;
  onNavigate?: (section: PartnerSection) => void;
}> = ({ section, onNavigate }) => {
  const show = (s: PartnerSection) => !section || section === s;
  const space = usePartnerSpace();
  const { partner, stats, projects, loading, loadError } = space;

  if (loading && !partner)
    return <Card className="text-[14px] text-ink-500">Chargement de votre espace partenaire…</Card>;
  if (!partner) {
    return (
      <EmptyState
        icon={<Briefcase className="h-6 w-6" />}
        title="Aucun partenariat lié à ce compte"
        text={loadError || "Candidatez au programme SEN AURA PARTNERS depuis la page Partenaires."}
      />
    );
  }

  return (
    <div className="space-y-6">
      {show("overview") && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-eyebrow text-gold-700">
                Partenaire {partner.partnershipType}
              </p>
              <h2 className="text-[20px] font-extrabold text-navy-900">{partner.companyName}</h2>
              <p className="text-[13px] text-ink-500">
                {partner.contactName} · {partner.city} · réf. {partner.id}
              </p>
            </div>
            <StatusBadge status={partner.status} />
          </div>
        </Card>
      )}

      {loadError && <Notice tone="warning">{loadError}</Notice>}

      {show("badge") && (
        <Card>
          <CardHeader title="Mon badge partenaire" />
          <PartnerBadgeCard partner={partner} />
        </Card>
      )}

      {stats && (show("overview") || show("payouts")) && <PartnerStats stats={stats} />}

      {(show("projects") || section === "overview") && (
        <PartnerProjectsCard section={section} onNavigate={onNavigate} projects={projects} />
      )}

      {show("payouts") && <PartnerPayouts space={space} />}
    </div>
  );
};
