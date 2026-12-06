import React from "react";
import { ArrowRight, FlaskConical } from "lucide-react";
import { Badge, SectionHeading, cardClass } from "@/shared/ui";

const LAB_PROJECTS = [
  {
    title: "Assistant IA wolof & français",
    tag: "IA générative",
    text: "Synthèse vocale et compréhension des langues locales pour l'inclusion numérique.",
    stage: "Bêta test",
  },
  {
    title: "Plateforme offline-first",
    tag: "Web & SMS",
    text: "Applications qui fonctionnent sans connexion stable, synchronisées par SMS.",
    stage: "Déployé en PME",
  },
  {
    title: "IoT solaire & capteurs",
    tag: "Énergie",
    text: "Suivi à distance du rendement solaire et des pompes agricoles.",
    stage: "Prototype validé",
  },
  {
    title: "Moteur SaaS multi-boutiques",
    tag: "Cloud",
    text: "Création instantanée de boutiques en ligne pour le commerce local.",
    stage: "En production",
  },
];

/** SEN AURA LAB : projets de recherche ouverts aux partenaires de test. */
export const PartnersLabInnovation: React.FC<{ onRequestAccess: (projectTitle: string) => void }> = ({
  onRequestAccess,
}) => (
  <section aria-labelledby="eco-lab-titre">
    <SectionHeading
      title={<span id="eco-lab-titre">SEN AURA LAB — innovation</span>}
      subtitle="Nos projets de recherche menés au Sénégal, ouverts aux partenaires de test."
    />
    <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {LAB_PROJECTS.map((p) => (
        <li key={p.title} className={`${cardClass} flex flex-col p-5`}>
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-900 text-gold-500">
              <FlaskConical className="h-5 w-5" />
            </span>
            <Badge tone="info">{p.stage}</Badge>
          </div>
          <p className="mt-4 text-[12px] font-semibold uppercase tracking-wide text-gold-700">{p.tag}</p>
          <p className="mt-1 text-[15.5px] font-bold text-navy-900">{p.title}</p>
          <p className="mt-1 flex-1 text-[13.5px] leading-relaxed text-ink-600">{p.text}</p>
          <button
            type="button"
            onClick={() => onRequestAccess(p.title)}
            className="mt-4 inline-flex items-center gap-1.5 self-start text-[13.5px] font-semibold text-navy-900 hover:text-gold-700"
          >
            Devenir partenaire de test <ArrowRight className="h-4 w-4" />
          </button>
        </li>
      ))}
    </ul>
  </section>
);
