import React, { useCallback, useState } from "react";
import { Briefcase, FileUser } from "lucide-react";
import type { CvPurpose } from "@/domains/contenu";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";
import { Button, Container, PageHero, buttonClass } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { RegisterPartnerModal } from "@/features/partners";
import { CvSubmissionModal } from "../../components/CvSubmissionModal";
import { OffersSection } from "./OffersSection";
import { JoinOptions, type JoinChoice } from "./JoinOptions";

type Dialog = { kind: "cv"; purpose: CvPurpose; offer?: PublicOfferDTO } | { kind: "partner" } | null;

const PURPOSE_OF: Partial<Record<JoinChoice, CvPurpose>> = {
  spontaneous: "CANDIDATURE_SPONTANEE",
  volunteer: "BENEVOLAT",
  participate: "PARTICIPATION",
};

/**
 * Page « Rejoindre SEN AURA TECH » (onglet `rejoindre`) : offres publiées par l'équipe (filtre par type, postuler),
 * candidature spontanée, bénévolat ou participation (CvSubmissionModal → vivier de l'équipe), et liens vers les
 * programmes partenaires (RegisterPartnerModal) et ambassadeurs (page du programme).
 */
export const JoinPage: React.FC = () => {
  const { navigate } = useSiteNav();
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = useCallback(() => setDialog(null), []);
  const openCv = (purpose: CvPurpose, offer?: PublicOfferDTO) => setDialog({ kind: "cv", purpose, offer });

  const choose = (choice: JoinChoice) => {
    const purpose = PURPOSE_OF[choice];
    if (purpose) return openCv(purpose);
    if (choice === "partner") return setDialog({ kind: "partner" });
    navigate("ambassadeur");
  };

  return (
    <>
      <PageHero
        title="Rejoindre SEN AURA TECH"
        subtitle="Emploi, stage, mission freelance, bénévolat ou partenariat : construisons ensemble le numérique au Sénégal."
        image="/images/pages/banner-network.webp"
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "À propos", tab: "a_propos" }, { label: "Rejoindre" }]}
        onNavigate={navigate}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <a href="#offres" className={buttonClass("secondary", "lg")}>
            <Briefcase className="h-5 w-5" aria-hidden="true" /> Voir les offres
          </a>
          <Button
            variant="outline"
            size="lg"
            icon={<FileUser className="h-5 w-5" />}
            onClick={() => openCv("CANDIDATURE_SPONTANEE")}
          >
            Candidature spontanée
          </Button>
        </div>
      </PageHero>

      <Container className="space-y-16 py-8 lg:space-y-20 lg:py-10">
        <OffersSection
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
