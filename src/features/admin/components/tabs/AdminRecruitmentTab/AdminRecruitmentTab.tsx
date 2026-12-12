/**
 * Administration → Recrutement & candidatures : candidatures reçues (vivier, réponses aux offres, bénévolat,
 * participation ; contenu.talents) et offres publiées par l'équipe (contenu.recrutement). Les candidatures
 * partenaires et ambassadeurs gardent leurs écrans (liens en tête, si le membre peut les ouvrir). Droits d'équipe :
 * useRights (affichage seulement, le serveur revérifie).
 */
import React, { useState } from "react";
import { Handshake, Megaphone } from "lucide-react";
import { useCanOpenTab, useRights } from "@/shared/shell";
import { Button, Notice, Tabs } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import type { AdminDashboardProps } from "../../../types";
import { SubmissionsSection } from "./SubmissionsSection";
import { OffersSection } from "./OffersSection";

type Section = "submissions" | "offers";

export const AdminRecruitmentTab: React.FC<AdminDashboardProps> = ({ setAdminTab }) => {
  const can = {
    ...useRights({
      readCvs: ["contenu.talents", "lire"],
      decide: ["contenu.talents", "modifier"],
      deleteCv: ["contenu.talents", "supprimer"],
      readOffers: ["contenu.recrutement", "lire"],
      createOffer: ["contenu.recrutement", "creer"],
      editOffer: ["contenu.recrutement", "modifier"],
    }),
    partners: useCanOpenTab("partners"),
    ambassadors: useCanOpenTab("ambassadors"),
  };
  const sections = [
    ...(can.readCvs ? [{ id: "submissions" as const, label: "Candidatures" }] : []),
    ...(can.readOffers ? [{ id: "offers" as const, label: "Offres" }] : []),
  ];
  const [chosen, setSection] = useState<Section>("submissions");
  const section = sections.some((s) => s.id === chosen) ? chosen : sections[0]?.id;
  const [offerFilter, setOfferFilter] = useState<string | undefined>();

  const showOfferCandidates = (offerId: string) => {
    setOfferFilter(offerId);
    setSection("submissions");
  };

  return (
    <div className="space-y-5">
      <TabHeader
        title="Recrutement & candidatures"
        subtitle="Offres d'emploi, de stage, freelance et bénévolat ; candidatures reçues, étude et décision de l'équipe."
        actions={
          <span className="flex flex-wrap gap-2">
            {can.partners && (
              <Button
                size="sm"
                variant="outline"
                icon={<Handshake className="h-4 w-4" />}
                onClick={() => setAdminTab("partners")}
              >
                Candidatures partenaires
              </Button>
            )}
            {can.ambassadors && (
              <Button
                size="sm"
                variant="outline"
                icon={<Megaphone className="h-4 w-4" />}
                onClick={() => setAdminTab("ambassadors")}
              >
                Candidatures ambassadeurs
              </Button>
            )}
          </span>
        }
      />
      {sections.length > 1 && <Tabs<Section> items={sections} value={section ?? "submissions"} onChange={setSection} />}
      {!section && <Notice tone="info">Votre rôle ne donne accès ni aux candidatures ni aux offres.</Notice>}
      {section === "submissions" && (
        <SubmissionsSection
          canDecide={can.decide}
          canDelete={can.deleteCv}
          canReadOffers={can.readOffers}
          offerId={offerFilter}
          onOfferIdChange={setOfferFilter}
        />
      )}
      {section === "offers" && (
        <OffersSection
          canCreate={can.createOffer}
          canEdit={can.editOffer}
          onShowCandidates={can.readCvs ? showOfferCandidates : undefined}
        />
      )}
    </div>
  );
};
