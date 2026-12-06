import React, { useCallback, useState } from "react";
import { Handshake, UserPlus } from "lucide-react";
import type { PoleType } from "@/services/api/contracts";
import { Button, Container, CtaBand, PageHero, buttonClass } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { CvSubmissionModal, WhatsAppGroupModal } from "@/features/community";
import { PartnersProgramme } from "../components/PartnersProgramme";
import { PartnersLabInnovation } from "../components/PartnersLabInnovation";
import { PartnersCommunity } from "../components/PartnersCommunity";
import { PartnersImpact } from "../components/PartnersImpact";
import { RegisterPartnerModal } from "../components/RegisterPartnerModal";
import { SubmitImpactModal } from "../components/SubmitImpactModal";
import { PartnerDirectory } from "../components/PartnerDirectory";
import { PartnerVerification } from "../components/PartnerVerification";
import { EcosystemAmbassadors, EcosystemNav, EcosystemPartners, EcosystemStats } from "../components/EcosystemSections";
import { isModuleOn, useModulePage, useSystemConfig } from "@/config/system-config";
import { useSiteBanner } from "@/shared/shell";

interface PartnersEcosystemPageProps {
  /** Conservé pour compatibilité avec App.tsx ; la devise vient de useSiteNav(). */
  currency?: "FCFA" | "EUR";
  onOpenQuoteModal?: (pole?: PoleType, title?: string) => void;
}

type OpenDialog = "register" | "impact" | "cv" | "whatsapp" | null;

/** Bannière de marque ; remplaçable depuis Administration → Visuels du site. */
const BANNER = {
  src: "/images/banners/partenaires-large.webp",
  alt: "SEN AURA TECH, Partenaires & Écosystème : grandissons ensemble, réussissons ensemble ! Partenaires rémunérés au résultat, ambassadeurs vérifiés, SEN AURA LAB et communauté tech. Devenez partenaire.",
  width: 2172,
  height: 724,
};

/** Page « Partenaires & Écosystème » (onglet `ecosystem`). */
export const PartnersEcosystemPage: React.FC<PartnersEcosystemPageProps> = ({ onOpenQuoteModal }) => {
  const { navigate, openQuote: siteOpenQuote } = useSiteNav();
  const openQuote = onOpenQuoteModal ?? siteOpenQuote;
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const config = useSystemConfig();
  const showAmbassadors = config.ecosystem?.showAmbassadors !== false && isModuleOn(config, "ambassadeurs");
  const close = useCallback(() => setDialog(null), []);

  const page = useModulePage("partenaires");
  const banner = useSiteBanner("banniere.partenaires", BANNER);
  return (
    <>
      <PageHero
        title={page.title || "Partenaires & Écosystème"}
        subtitle={
          page.subtitle ||
          "Le réseau SEN AURA TECH : des partenaires rémunérés au résultat, des ambassadeurs vérifiés, un laboratoire d'innovation et une communauté tech engagée."
        }
        // Photo choisie dans Paramètres → Pages : elle remplace la bannière de marque
        image={page.image || undefined}
        banner={page.image ? undefined : banner}
        breadcrumb={[
          { label: "Accueil", tab: "home" },
          { label: "À propos", tab: "a_propos" },
          { label: "Partenaires & Écosystème" },
        ]}
        onNavigate={navigate}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            variant="secondary"
            size="lg"
            icon={<UserPlus className="h-5 w-5" />}
            onClick={() => setDialog("register")}
          >
            Devenir partenaire
          </Button>
          <a href="#eco-partenaires" className={buttonClass("outline", "lg")}>
            Nos partenaires
          </a>
        </div>
      </PageHero>

      <Container className="space-y-16 py-8 lg:space-y-20 lg:py-10">
        {/* Page consacrée au RÉSEAU : qui nous sommes, l'équipe et les valeurs sont sur « À propos » (pas de doublon). */}
        <EcosystemNav
          items={[
            { id: "eco-partenaires", label: "Nos partenaires" },
            ...(showAmbassadors ? [{ id: "eco-ambassadeurs", label: "Nos ambassadeurs" }] : []),
            { id: "eco-programme-section", label: "Devenir partenaire" },
            { id: "eco-lab", label: "SEN AURA LAB" },
            { id: "eco-communaute", label: "Communauté" },
            { id: "eco-impact", label: "Impact social" },
          ]}
        />

        <EcosystemStats />

        <EcosystemPartners onBecomePartner={() => setDialog("register")} />

        <EcosystemAmbassadors onJoin={() => navigate("ambassadeur")} />

        <div id="eco-programme-section" className="scroll-mt-32">
          <PartnersProgramme
            onRegister={() => setDialog("register")}
            onSubmitProject={() => openQuote("SOLUTIONS_NUMERIQUES", "Projet apporté par un partenaire")}
          />
        </div>

        <PartnerVerification />

        <PartnerDirectory />

        <div id="eco-lab" className="scroll-mt-32">
          <PartnersLabInnovation
            onRequestAccess={(title) =>
              openQuote("SOLUTIONS_NUMERIQUES", `SEN AURA LAB — partenariat de test : ${title}`)
            }
          />
        </div>

        <div id="eco-communaute" className="scroll-mt-32">
          <PartnersCommunity onJoinWhatsApp={() => setDialog("whatsapp")} onSubmitCv={() => setDialog("cv")} />
        </div>

        <div id="eco-impact" className="scroll-mt-32">
          <PartnersImpact onPropose={() => setDialog("impact")} />
        </div>

        <CtaBand
          icon={<Handshake className="h-6 w-6" />}
          title="Construisons ensemble"
          text="Entreprise, expert ou porteur de réseau : rejoignez l'écosystème SEN AURA TECH."
          action={
            <Button variant="secondary" onClick={() => setDialog("register")}>
              Devenir partenaire
            </Button>
          }
        />
      </Container>

      <RegisterPartnerModal open={dialog === "register"} onClose={close} />
      <SubmitImpactModal open={dialog === "impact"} onClose={close} />
      <CvSubmissionModal isOpen={dialog === "cv"} onClose={close} />
      <WhatsAppGroupModal isOpen={dialog === "whatsapp"} onClose={close} />
    </>
  );
};
