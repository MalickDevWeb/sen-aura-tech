import React, { useState } from "react";
import {
  ArrowRight,
  BadgePercent,
  BarChart3,
  BookOpen,
  ChevronDown,
  FileCheck2,
  Handshake,
  LayoutGrid,
  QrCode,
  Send,
  ShieldCheck,
  Smartphone,
  Trophy,
  UserPlus,
  Wallet,
} from "lucide-react";
import { Button, Card, Container, CtaBand, PageHero, PriceDisplay, SectionHeading, buttonClass, cardClass } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { store } from "@/shared/state/store";
import { AmbassadorApplicationModal } from "../../application/AmbassadorApplicationModal";
import { COMMISSION_TIERS, commissionFor } from "../../constants/program";
import { AmbassadorVerification } from "../components/AmbassadorVerification";

interface AmbassadorPublicPageProps {
  currency?: "FCFA" | "EUR";
  onNavigateToDashboard?: () => void;
  onOpenQuoteModal?: () => void;
}

const HIGHLIGHTS = [
  { value: "Jusqu'à 20 %", label: "de commission par contrat", Icon: BadgePercent },
  { value: "Wave & Orange Money", label: "pour vos retraits", Icon: Smartphone },
  { value: "Premier déclarant", label: "prospect protégé à votre nom", Icon: ShieldCheck },
  { value: "6 pôles", label: "de solutions à recommander", Icon: LayoutGrid },
];

const STEPS = [
  { title: "Candidatez", text: "Remplissez le formulaire en 4 étapes : coordonnées, expérience, réseau et motivation.", Icon: Send },
  { title: "Recevez votre matricule", text: "Après validation, vous obtenez votre matricule, votre lien personnel, votre QR code et le kit marketing.", Icon: FileCheck2 },
  { title: "Déclarez vos prospects", text: "Enregistrez chaque entreprise intéressée dans votre espace : elle est horodatée et attribuée à vous.", Icon: UserPlus },
  { title: "Touchez vos commissions", text: "Quand le projet est signé et payé, votre commission est validée. Demandez votre retrait en un clic.", Icon: Wallet },
];

const BENEFITS = [
  { title: "Lien et QR code personnels", text: "Chaque contact venu par votre lien ou votre carte d'ambassadeur vous est rattaché.", Icon: QrCode },
  { title: "Kit marketing officiel", text: "Présentations, affiches, brochures, logos et messages prêts à partager.", Icon: BookOpen },
  { title: "Catalogue de solutions", text: "Applications, ERP, vidéosurveillance, solaire, formations : des offres claires à présenter.", Icon: LayoutGrid },
  { title: "Suivi en temps réel", text: "Suivez l'avancement de chaque prospect, du premier contact à la signature.", Icon: BarChart3 },
  { title: "Classement du réseau", text: "Comparez vos résultats et faites-vous remarquer parmi les meilleurs apporteurs.", Icon: Trophy },
  { title: "Accompagnement commercial", text: "Nos équipes techniques prennent le relais pour l'étude, le devis et la réalisation.", Icon: Handshake },
];

const FAQ = [
  {
    q: "Qui peut devenir ambassadeur ?",
    a: "Toute personne disposant d'un réseau professionnel : commerciaux, consultants, entrepreneurs, techniciens, enseignants, étudiants… Aucune compétence technique n'est requise : nos équipes s'occupent de l'étude et de la réalisation.",
  },
  { q: "L'inscription est-elle payante ?", a: "Non. La candidature et l'accès à l'espace ambassadeur sont gratuits. Vous êtes rémunéré uniquement à la commission sur les projets signés." },
  {
    q: "Comment ma commission est-elle calculée ?",
    a: "Elle est calculée sur le montant du projet signé, selon le barème ci-dessus (de 10 % à 20 %). Elle est validée dès que le client a réglé son acompte, et apparaît alors dans votre espace.",
  },
  {
    q: "Comment suis-je payé ?",
    a: "Depuis l'onglet « Commissions » de votre espace, vous demandez le retrait de votre solde validé par Wave, Orange Money ou virement bancaire. L'équipe financière traite la demande et vous communique la référence du versement.",
  },
  {
    q: "Que se passe-t-il si deux ambassadeurs présentent le même client ?",
    a: "La règle du premier déclarant s'applique : le prospect est attribué à l'ambassadeur qui l'a enregistré en premier sur la plateforme, avec horodatage. Déclarez donc vos prospects avant toute démarche commerciale.",
  },
  { q: "Combien de temps prend la validation de ma candidature ?", a: "Notre équipe étudie chaque dossier individuellement et vous répond par email et WhatsApp. Vous pouvez nous contacter à tout moment pour suivre votre demande." },
];

const PRESETS = [
  { label: "Site web", amount: 500_000 },
  { label: "ERP / application", amount: 1_500_000 },
  { label: "Caméras & solaire", amount: 3_000_000 },
  { label: "Projet SI", amount: 5_000_000 },
];

/** Page publique du Programme Ambassadeurs (onglet « ambassadeur »). */
export const AmbassadorPublicPage: React.FC<AmbassadorPublicPageProps> = ({ onNavigateToDashboard, onOpenQuoteModal }) => {
  const { navigate } = useSiteNav();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [projectAmount, setProjectAmount] = useState(1_500_000);
  const calc = commissionFor(projectAmount);
  const open = () => setIsModalOpen(true);

  const goToSpace = () => {
    store.switchRole("AMBASSADOR");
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
        image="/images/pages/marketplace.webp"
        imageAlt=""
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "Programme Ambassadeurs" }]}
        onNavigate={navigate}
      >
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" size="lg" onClick={open} iconRight={<ArrowRight className="h-4 w-4" />}>
            Devenir ambassadeur
          </Button>
          {store.isLoggedIn && (
            <button type="button" onClick={goToSpace} className={buttonClass("outline", "lg")}>
              Mon espace ambassadeur
            </button>
          )}
        </div>
      </PageHero>

      <Container className="space-y-16 py-12 lg:space-y-20 lg:py-16">
        {/* Vérification d'un ambassadeur (QR code / lien ?amb=MATRICULE) et parrainage */}
        <AmbassadorVerification onOpenQuoteModal={onOpenQuoteModal} />

        {/* Points clés */}
        <ul className={`${cardClass} grid grid-cols-1 divide-y divide-ink-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x`}>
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
          <SectionHeading title={<span id="amb-how">Comment ça marche ?</span>} subtitle="Quatre étapes, de la candidature à votre première commission." />
          <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ title, text, Icon }, i) => (
              <li key={title} className={`${cardClass} relative p-6`}>
                <span className="absolute right-5 top-5 font-display text-[34px] font-extrabold leading-none text-ink-100" aria-hidden="true">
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
        <section aria-labelledby="amb-commission">
          <SectionHeading title={<span id="amb-commission">Vos commissions</span>} subtitle="Un barème simple, calculé sur le montant du projet signé." />
          <div className="mt-8 grid gap-6 lg:grid-cols-5">
            <Card padding="lg" className="lg:col-span-2">
              <h3 className="text-[16px] font-bold text-navy-900">Barème de commission</h3>
              <table className="mt-4 w-full text-[14px]">
                <caption className="sr-only">Taux de commission selon le montant du projet</caption>
                <thead>
                  <tr className="border-b border-ink-100 text-left text-[12px] font-semibold uppercase tracking-[0.04em] text-ink-600">
                    <th scope="col" className="pb-2.5">Montant du projet</th>
                    <th scope="col" className="pb-2.5 text-right">Commission</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {COMMISSION_TIERS.map((t) => {
                    const active = t.rate === calc.ratePercent;
                    return (
                      <tr key={t.rate} className={active ? "bg-gold-50" : undefined}>
                        <td className="py-3 pl-2 text-navy-900">{t.label}</td>
                        <td className="py-3 pr-2 text-right">
                          <span className={`inline-flex min-w-[3.5rem] justify-center rounded-full px-2.5 py-0.5 text-[13px] font-bold ${active ? "bg-gold-500 text-navy-950" : "bg-navy-50 text-navy-950"}`}>
                            {t.rate} %
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="mt-4 text-[13px] leading-relaxed text-ink-600">
                La commission est validée après l'encaissement de l'acompte du client, puis versée sur demande par Wave, Orange Money ou virement.
              </p>
            </Card>

            <Card padding="lg" className="lg:col-span-3">
              <h3 className="text-[16px] font-bold text-navy-900">Simulez votre gain</h3>
              <p className="mt-1 text-[14px] text-ink-600">Choisissez le montant estimé du projet que vous apportez.</p>

              <div className="mt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor="amb-amount" className="text-[13px] font-semibold text-navy-900">
                    Montant du projet
                  </label>
                  <PriceDisplay variant="amount" amountFcfa={projectAmount} className="text-[16px]" />
                </div>
                <input
                  id="amb-amount"
                  type="range"
                  min={200_000}
                  max={10_000_000}
                  step={100_000}
                  value={projectAmount}
                  onChange={(e) => setProjectAmount(Number(e.target.value))}
                  className="mt-3 h-2 w-full cursor-pointer accent-gold-500"
                />
                <div className="mt-1 flex justify-between text-[12px] text-ink-500">
                  <span>200 000 FCFA</span>
                  <span>10 000 000 FCFA</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.amount}
                    type="button"
                    aria-pressed={projectAmount === p.amount}
                    onClick={() => setProjectAmount(p.amount)}
                    className={`h-9 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                      projectAmount === p.amount ? "bg-navy-900 text-on-strong" : "border border-ink-200 bg-white text-navy-900 hover:bg-ink-100"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-navy-900 p-5 sm:flex-row sm:items-center sm:justify-between" aria-live="polite">
                <div>
                  <p className="text-[13px] font-medium text-on-strong/75">Votre commission estimée ({calc.ratePercent} %)</p>
                  <PriceDisplay variant="amount" amountFcfa={calc.amountFcfa} className="mt-0.5 block font-display text-[28px] text-gold-400!" />
                </div>
                <Button variant="secondary" onClick={open} iconRight={<ArrowRight className="h-4 w-4" />}>
                  Je me lance
                </Button>
              </div>
              <p className="mt-3 text-[12.5px] text-ink-500">Estimation indicative ; le montant définitif dépend du contrat signé.</p>
            </Card>
          </div>
        </section>

        {/* Avantages */}
        <section aria-labelledby="amb-benefits">
          <SectionHeading title={<span id="amb-benefits">Ce que vous obtenez</span>} subtitle="Tous les outils pour recommander nos solutions en toute confiance." />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map(({ title, text, Icon }) => (
              <li key={title} className={`${cardClass} flex gap-4 p-5`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-600">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[15.5px] font-bold text-navy-900">{title}</span>
                  <span className="mt-1 block text-[13.5px] leading-relaxed text-ink-600">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Règle du premier déclarant */}
        <div className="flex flex-col gap-5 rounded-[20px] border border-navy-100 bg-navy-50 p-6 sm:flex-row sm:items-center lg:p-8">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-gold-500">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <div className="flex-1">
            <h2 className="text-[18px] font-bold text-navy-900">Vos prospects sont protégés</h2>
            <p className="mt-1 text-[14.5px] leading-relaxed text-ink-700">
              Chaque prospect déclaré reçoit un code unique horodaté. Il reste attribué au premier ambassadeur qui l'a enregistré : déclarez-le avant toute démarche commerciale.
            </p>
          </div>
        </div>

        {/* FAQ */}
        <section aria-labelledby="amb-faq" className="mx-auto max-w-3xl">
          <SectionHeading title={<span id="amb-faq">Questions fréquentes</span>} />
          <div className="mt-8 space-y-3">
            {FAQ.map(({ q, a }) => (
              <details key={q} className={`${cardClass} group px-5 py-4`}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-navy-900 [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown className="h-5 w-5 shrink-0 text-gold-600 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-3 text-[14px] leading-relaxed text-ink-600">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <CtaBand
          icon={<Handshake className="h-6 w-6" />}
          title="Prêt à rejoindre le réseau ?"
          text="La candidature prend quelques minutes et ne vous engage à rien."
          action={
            <Button variant="secondary" onClick={open} iconRight={<ArrowRight className="h-4 w-4" />}>
              Devenir ambassadeur
            </Button>
          }
        />
      </Container>

      <AmbassadorApplicationModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
};
