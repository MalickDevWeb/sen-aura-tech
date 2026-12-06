import React, { useEffect, useState } from "react";
import { getSession, sessionActions } from "@/shared/shell";
import { ArrowRight } from "lucide-react";
import { Button, Container, PageHero, SectionHeading, buttonClass, cardClass } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { AmbassadorApplicationModal } from "../../../application/AmbassadorApplicationModal";
import { AmbassadorDirectory } from "../../components/AmbassadorDirectory";
import { AmbassadorVerification } from "../../components/AmbassadorVerification";
import { HIGHLIGHTS, STEPS } from "./content";
import { CommissionSection } from "./CommissionSection";
import { InfoSections } from "./InfoSections";
import { AmbassadorCta } from "./AmbassadorCta";

interface AmbassadorPublicPageProps {
  currency?: "FCFA" | "EUR";
  onNavigateToDashboard?: () => void;
  onOpenQuoteModal?: () => void;
}

/** Page publique du Programme Ambassadeurs (onglet « ambassadeur »). */
export const AmbassadorPublicPage: React.FC<AmbassadorPublicPageProps> = ({
  onNavigateToDashboard,
  onOpenQuoteModal,
}) => {
  const { navigate } = useSiteNav();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const open = () => setIsModalOpen(true);
  // Lien direct vers la candidature (« Devenir ambassadeur » de l'accueil, partage) : /ambassadeurs?candidature=1
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("candidature")) return;
    setIsModalOpen(true);
    url.searchParams.delete("candidature"); // fermée, la fenêtre ne se rouvre pas au rechargement
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, []);

  const goToSpace = () => {
    sessionActions.switchRole("AMBASSADOR");
    onNavigateToDashboard?.();
  };

  return (
    <>
      <PageHero
        title={
          <>
            Programme <span className="text-gold-500">Ambassadeurs</span>
          </>
        }
        subtitle="Recommandez les solutions SEN AURA TECH à votre réseau, apportez des projets et touchez jusqu'à 20 % de commission sur chaque contrat signé."
        banner={{
          src: "/images/banners/ambassadeurs-programme.webp",
          alt: "Programme Ambassadeurs SEN AURA TECH : recommandez, gagnez ensemble ! Une ambassadrice en polo blanc SEN AURA TECH montre sa carte avec QR code. QR code personnel, retraits Wave & Orange Money, prospect protégé à votre nom, 6 pôles à recommander. Recommander, accompagner, gagner.",
          width: 1672,
          height: 941,
        }}
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "Programme Ambassadeurs" }]}
        onNavigate={navigate}
      >
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" size="lg" onClick={open} iconRight={<ArrowRight className="h-4 w-4" />}>
            Devenir ambassadeur
          </Button>
          {getSession().isLoggedIn && (
            <button type="button" onClick={goToSpace} className={buttonClass("outline", "lg")}>
              Mon espace ambassadeur
            </button>
          )}
        </div>
      </PageHero>

      <Container className="space-y-16 py-12 lg:space-y-20 lg:py-16">
        {/* Vérification d'un ambassadeur (QR code / lien ?amb=MATRICULE) et parrainage */}
        <AmbassadorVerification onOpenQuoteModal={onOpenQuoteModal} />

        {/* Annuaire public des ambassadeurs validés (aperçu sans écraser un parrain mémorisé) */}
        <AmbassadorDirectory onOpenQuoteModal={onOpenQuoteModal} />

        {/* Points clés */}
        <ul
          className={`${cardClass} grid grid-cols-1 divide-y divide-ink-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x`}
        >
          {HIGHLIGHTS.map(({ value, label, Icon }) => (
            <li key={value} className="flex items-center gap-3.5 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-600">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[16px] font-extrabold text-navy-900">{value}</span>
                <span className="block text-[13px] text-ink-600">{label}</span>
              </span>
            </li>
          ))}
        </ul>

        {/* Comment ça marche */}
        <section aria-labelledby="amb-how">
          <SectionHeading
            title={<span id="amb-how">Comment ça marche ?</span>}
            subtitle="Quatre étapes, de la candidature à votre première commission."
          />
          <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ title, text, Icon }, i) => (
              <li key={title} className={`${cardClass} relative p-6`}>
                <span
                  className="absolute right-5 top-5 font-display text-[34px] font-extrabold leading-none text-ink-100"
                  aria-hidden="true"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-gold-500">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-[16.5px] font-bold text-navy-900">
                  <span className="sr-only">Étape {i + 1} : </span>
                  {title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-ink-600">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Commissions */}
        <CommissionSection onApply={open} />

        <InfoSections />

        <AmbassadorCta onApply={open} />
      </Container>

      <AmbassadorApplicationModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
};
