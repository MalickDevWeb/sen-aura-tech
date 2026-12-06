import React from "react";
import { HandHeart, Lightbulb, Rocket, Search } from "lucide-react";
import { Button, SectionHeading, cardClass } from "@/shared/ui";

const STEPS = [
  { title: "Proposition", text: "Une association, un groupement ou une école nous est proposé.", Icon: Lightbulb },
  { title: "Sélection", text: "Chaque trimestre, l'équipe retient un projet à fort impact local.", Icon: Search },
  { title: "Réalisation", text: "Nous concevons la solution numérique gratuitement ou à coût réduit.", Icon: Rocket },
];

/** SEN AURA IMPACT : un projet social accompagné chaque trimestre. */
export const PartnersImpact: React.FC<{ onPropose: () => void }> = ({ onPropose }) => (
  <section aria-labelledby="eco-impact-titre" className={`${cardClass} p-6 lg:p-10`}>
    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <SectionHeading
        align="left"
        title={<span id="eco-impact-titre">Projets à impact social</span>}
        subtitle="Chaque trimestre, SEN AURA TECH accompagne une structure locale dans sa transformation numérique."
      />
      <Button
        variant="secondary"
        icon={<HandHeart className="h-4 w-4" />}
        onClick={onPropose}
        className="self-start lg:self-auto"
      >
        Proposer un projet
      </Button>
    </div>
    <ol className="mt-8 grid gap-4 md:grid-cols-3">
      {STEPS.map(({ title, text, Icon }, i) => (
        <li key={title} className="rounded-2xl bg-ink-50 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-gold-600 shadow-card">
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-[12px] font-semibold uppercase tracking-wide text-ink-500">Étape {i + 1}</span>
          </div>
          <p className="mt-3 text-[15px] font-bold text-navy-900">{title}</p>
          <p className="mt-1 text-[13.5px] leading-relaxed text-ink-600">{text}</p>
        </li>
      ))}
    </ol>
  </section>
);
