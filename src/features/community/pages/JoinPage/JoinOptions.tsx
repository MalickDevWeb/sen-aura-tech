import React from "react";
import { ArrowRight, GraduationCap, HandHeart, Handshake, Mail, Megaphone, type LucideIcon } from "lucide-react";
import { SectionHeading } from "@/shared/ui";

export type JoinChoice = "partner" | "internship" | "volunteer" | "contact" | "ambassador";

const OPTIONS: { id: JoinChoice; icon: LucideIcon; title: string; text: string }[] = [
  {
    id: "partner",
    icon: Handshake,
    title: "Partenariat",
    text: "Entreprise, apporteur d'affaires ou expert : travaillons ensemble, rémunéré au résultat.",
  },
  {
    id: "internship",
    icon: GraduationCap,
    title: "Stages",
    text: "Étudiant ou jeune diplômé : voyez nos stages ouverts ou proposez le vôtre.",
  },
  {
    id: "volunteer",
    icon: HandHeart,
    title: "Bénévolat",
    text: "Ateliers numériques, événements, accompagnement des jeunes : donnez un peu de votre temps.",
  },
  {
    id: "contact",
    icon: Mail,
    title: "Contact",
    text: "Une idée, une question, une autre envie de contribuer ? Écrivez à l'équipe.",
  },
];

/** Autres façons de rejoindre SEN AURA TECH (maquette) : 4 tuiles, puis le programme ambassadeurs. */
export const JoinOptions: React.FC<{ onChoose: (choice: JoinChoice) => void }> = ({ onChoose }) => (
  <section aria-labelledby="join-options" className="space-y-6">
    <SectionHeading
      title={<span id="join-options">Autres façons de nous rejoindre</span>}
      subtitle="Chaque demande arrive à l'équipe, qui l'étudie et vous répond."
    />
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {OPTIONS.map(({ id, icon: Icon, title, text }) => (
        <li key={id}>
          <button
            type="button"
            onClick={() => onChoose(id)}
            className="group flex h-full w-full flex-col items-center rounded-[20px] border border-ink-100 bg-white px-4 py-6 text-center shadow-card transition-all hover:-translate-y-1 hover:border-gold-300 hover:shadow-raised sm:px-5"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-900 text-gold-500 transition-transform group-hover:scale-105">
              <Icon className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="mt-3 text-[16px] font-bold text-navy-900">{title}</span>
            <span className="mt-1 hidden text-[13.5px] leading-relaxed text-ink-600 sm:block">{text}</span>
            <ArrowRight
              className="mt-3 h-4 w-4 text-gold-700 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </button>
        </li>
      ))}
    </ul>
    <p className="text-center text-[14px] text-ink-600">
      Vous préférez recommander nos solutions ?{" "}
      <button
        type="button"
        onClick={() => onChoose("ambassador")}
        className="inline-flex items-center gap-1 font-semibold text-navy-900 underline-offset-4 hover:underline"
      >
        <Megaphone className="h-4 w-4 text-gold-600" aria-hidden="true" /> Devenir ambassadeur
      </button>
    </p>
  </section>
);
