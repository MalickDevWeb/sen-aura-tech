import React from "react";
import { AlertCircle, GraduationCap, MessageCircle, Monitor, Store, Sun, Target, Video } from "lucide-react";
import { Badge, Card, PriceDisplay, buttonClass } from "@/shared/ui";
import { commissionFor } from "../../../constants/program";
import { CopyLinkButton } from "../CopyLinkButton";
import { whatsappShareLink } from "@/services/notifications";

const SOLUTIONS = [
  {
    id: "SOL-001",
    title: "Application web / mobile sur mesure",
    desc: "Conception, développement et déploiement d'applications web, PWA et mobiles.",
    problem: "Numériser un métier, automatiser des tâches, encaisser par Wave / Orange Money.",
    target: "PME, cliniques, écoles, immobilier, transport",
    startingPriceFCFA: 1_500_000,
    Icon: Monitor,
  },
  {
    id: "SOL-002",
    title: "ERP & gestion commerciale",
    desc: "Gestion des stocks, facturation, caisse et suivi clients dans un seul outil.",
    problem: "Ventes suivies sur papier ou dans des fichiers Excel dispersés.",
    target: "Boutiques, grossistes, supermarchés, quincailleries",
    startingPriceFCFA: 500_000,
    Icon: Store,
  },
  {
    id: "SOL-003",
    title: "Vidéosurveillance IP 4K",
    desc: "Caméras 4K de nuit avec détection intelligente et contrôle à distance sur smartphone.",
    problem: "Vols, insécurité, besoin de surveiller une villa ou un chantier à distance.",
    target: "Résidences, chantiers, magasins, entrepôts",
    startingPriceFCFA: 295_000,
    Icon: Video,
  },
  {
    id: "SOL-004",
    title: "Installation solaire hybride",
    desc: "Kit solaire avec régulateur MPPT, batteries lithium et bascule automatique SENELEC.",
    problem: "Coupures d'électricité et factures d'énergie élevées.",
    target: "Villas, bureaux, fermes, boulangeries, hôtels",
    startingPriceFCFA: 1_200_000,
    Icon: Sun,
  },
  {
    id: "SOL-005",
    title: "SEN AURA Academy — formations",
    desc: "Formations certifiantes : IA, solaire, développement web, cybersécurité.",
    problem: "Montée en compétences des équipes et reconversion professionnelle.",
    target: "Étudiants, ingénieurs, entreprises pour leurs salariés",
    startingPriceFCFA: 150_000,
    Icon: GraduationCap,
  },
];

/** Solutions à recommander, avec partage direct du lien de parrainage. */
export const AmbassadorCatalogTab: React.FC<{ referralLink: string }> = ({ referralLink }) => (
  <div className="space-y-5">
    <p className="text-[14.5px] text-ink-600">
      Présentez ces solutions à votre réseau et partagez-les avec votre lien personnel : chaque demande reçue vous est
      attribuée.
    </p>
    <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {SOLUTIONS.map(({ id, title, desc, problem, target, startingPriceFCFA, Icon }) => {
        const est = commissionFor(startingPriceFCFA);
        const message = `Bonjour, je vous recommande la solution « ${title} » de SEN AURA TECH : ${referralLink}`;
        return (
          <Card as="li" key={id} className="flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy-900 text-gold-500">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <Badge tone="gold">Commission {est.ratePercent} %</Badge>
            </div>
            <h3 className="mt-4 text-[16px] font-bold leading-snug text-navy-900">{title}</h3>
            <p className="mt-1 text-[13.5px] leading-relaxed text-ink-600">{desc}</p>
            <dl className="mt-4 space-y-2 rounded-xl bg-ink-50 p-3.5 text-[13px]">
              <div className="flex gap-2">
                <Target className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                <div>
                  <dt className="inline font-semibold text-navy-900">Cible : </dt>
                  <dd className="inline text-ink-700">{target}</dd>
                </div>
              </div>
              <div className="flex gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                <div>
                  <dt className="inline font-semibold text-navy-900">Besoin résolu : </dt>
                  <dd className="inline text-ink-700">{problem}</dd>
                </div>
              </div>
            </dl>
            <div className="mt-auto pt-4">
              <div className="flex items-center justify-between border-t border-ink-100 pt-4 text-[13.5px]">
                <span className="text-ink-600">À partir de</span>
                <PriceDisplay variant="amount" amountFcfa={startingPriceFCFA} />
              </div>
              <div className="mt-1 flex items-center justify-between text-[13px]">
                <span className="text-ink-600">Votre commission dès</span>
                <PriceDisplay variant="amount" amountFcfa={est.amountFcfa} className="text-gold-700!" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a
                  href={whatsappShareLink(message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass("secondary", "sm")}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
                </a>
                <CopyLinkButton value={referralLink} label="Mon lien" variant="outline" size="sm" />
              </div>
            </div>
          </Card>
        );
      })}
    </ul>
  </div>
);
