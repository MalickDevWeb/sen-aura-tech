import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { PartnerDTO } from "@/services/api/contract/domains/quotes";
import { partnersApi } from "@/services/api/endpoints/partners";
import { setPartnerSpace } from "@/shared/state/partner-space";
import { Button } from "@/shared/ui";
import { ApplicationStatusCard } from "@/shared/components/ApplicationStatusCard";

const TITLES: Record<PartnerDTO["status"], string> = {
  EN_ATTENTE: "En cours d'étude",
  VALIDE: "Vous êtes partenaire",
  REFUSE: "Candidature non retenue",
  SUSPENDU: "Partenariat suspendu",
};

/**
 * Panneau « ma candidature partenaire » prêté à l'espace client (<ModulePanel id="partenaires.ma-candidature" />).
 * GET /api/partners/me : fiche liée au compte (avec son statut) ; 404 (aucune fiche) ou erreur : rien n'est affiché.
 */
export const MyPartnerApplicationPanel: React.FC = () => {
  const [partner, setPartner] = useState<PartnerDTO | null>(null);
  useEffect(() => {
    let alive = true;
    void partnersApi.me().then((res) => {
      if (alive) setPartner(res.ok && res.data?.partner ? res.data.partner : null);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!partner || partner.anonymizedAt) return null;
  const { status, id } = partner;
  return (
    <ApplicationStatusCard
      tone={status === "VALIDE" ? "valid" : status === "EN_ATTENTE" ? "pending" : "closed"}
      label="Candidature partenaire"
      title={TITLES[status]}
      action={
        status === "VALIDE" && (
          <Button
            size="sm"
            fullWidth
            iconRight={<ArrowRight className="h-4 w-4" />}
            onClick={() => setPartnerSpace(true)}
          >
            Ouvrir mon espace partenaire
          </Button>
        )
      }
    >
      Référence <strong className="text-navy-900">{id}</strong>
      {status === "EN_ATTENTE" && " : l'équipe étudie votre profil et vous recontacte par WhatsApp ou e-mail."}
      {status === "VALIDE" && " : vos projets, commissions et retraits sont dans votre espace partenaire."}
      {(status === "REFUSE" || status === "SUSPENDU") &&
        " : pour toute question, écrivez au support depuis « Messages »."}
    </ApplicationStatusCard>
  );
};
