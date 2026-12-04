import React, { useCallback, useState } from "react";
import type { CvPurpose } from "@/domains/contenu";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";
import { Container } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { RegisterPartnerModal } from "@/features/partners";
import { CvSubmissionModal } from "../../components/CvSubmissionModal";
import { JoinHero } from "./JoinHero";
import { OffersSection, type OfferFilter } from "./OffersSection";
import { JoinOptions, type JoinChoice } from "./JoinOptions";

type Dialog = { kind: "cv"; purpose: CvPurpose; offer?: PublicOfferDTO } | { kind: "partner" } | null;

/**
 * Page « Rejoindre SEN AURA TECH » (onglet `rejoindre`, maquette) : bandeau clair, offres publiées par l'équipe
 * (filtre par type, postuler, partager sur WhatsApp / Facebook / LinkedIn, lien direct ?offre=), puis les autres façons
 * de nous rejoindre : partenariat (RegisterPartnerModal), stages, bénévolat (CvSubmissionModal), contact, ambassadeurs.
 */
export const JoinPage: React.FC = () => {
  const { navigate } = useSiteNav();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [type, setType] = useState<OfferFilter>("ALL");
  const close = useCallback(() => setDialog(null), []);
  const openCv = (purpose: CvPurpose, offer?: PublicOfferDTO) => setDialog({ kind: "cv", purpose, offer });

  const choose = (choice: JoinChoice) => {
    if (choice === "partner") return setDialog({ kind: "partner" });
    if (choice === "volunteer") return openCv("BENEVOLAT");
    if (choice === "internship") {
      setType("STAGE");
      return document.getElementById("offres")?.scrollIntoView({ behavior: "smooth" });
    }
    navigate(choice === "contact" ? "contact" : "ambassadeur");
  };

  return (
    <>
      <JoinHero onNavigate={navigate} onSpontaneous={() => openCv("CANDIDATURE_SPONTANEE")} />

      <Container className="space-y-16 py-10 lg:space-y-20 lg:py-14">
        <OffersSection
          type={type}
          onTypeChange={setType}
          onApply={(offer) => openCv("OFFRE", offer)}
          onSpontaneous={() => openCv("CANDIDATURE_SPONTANEE")}
        />
        <JoinOptions onChoose={choose} />
      </Container>

      {dialog?.kind === "cv" && (
        <CvSubmissionModal
          key={dialog.offer?.id ?? dialog.purpose}
          isOpen
          onClose={close}
          purpose={dialog.purpose}
          offer={dialog.offer ? { id: dialog.offer.id, title: dialog.offer.title } : null}
        />
      )}
      <RegisterPartnerModal open={dialog?.kind === "partner"} onClose={close} />
    </>
  );
};
