import React from "react";
import { ArrowRight, FileUser, HandHeart, Handshake, Megaphone, UsersRound, type LucideIcon } from "lucide-react";
import { Button, Card, IconTile, SectionHeading } from "@/shared/ui";

export type JoinChoice = "spontaneous" | "volunteer" | "participate" | "partner" | "ambassador";

const OPTIONS: { id: JoinChoice; icon: LucideIcon; title: string; text: string; cta: string }[] = [
  {
    id: "spontaneous",
    icon: FileUser,
    title: "Candidature spontanée",
    text: "Aucune offre ne vous correspond ? Rejoignez notre vivier de talents : nous revenons vers vous dès qu'un poste s'ouvre.",
    cta: "Déposer mon CV",
  },
  {
    id: "volunteer",
    icon: HandHeart,
    title: "Bénévolat",
    text: "Ateliers numériques, événements, accompagnement des jeunes : donnez un peu de votre temps à nos actions.",
    cta: "Proposer mon aide",
  },
  {
    id: "participate",
    icon: UsersRound,
    title: "Participer à l'équipe",
    text: "Expert, mentor ou porteur d'idée : proposez de contribuer à un projet ou de rejoindre l'aventure.",
    cta: "Me proposer",
  },
  {
    id: "partner",
    icon: Handshake,
    title: "Devenir partenaire",
    text: "Entreprise, apporteur d'affaires ou expert : travaillez avec nous, rémunéré au résultat.",
    cta: "Devenir partenaire",
  },
  {
    id: "ambassador",
    icon: Megaphone,
    title: "Devenir ambassadeur",
    text: "Recommandez nos solutions avec votre QR code et touchez une commission sur chaque projet signé.",
    cta: "Découvrir le programme",
  },
];

/** Autres façons de rejoindre SEN AURA TECH : vivier, bénévolat, participation, partenariat, ambassadeurs. */
export const JoinOptions: React.FC<{ onChoose: (choice: JoinChoice) => void }> = ({ onChoose }) => (
  <section aria-labelledby="join-options" className="space-y-6">
    <SectionHeading
      align="left"
      title={<span id="join-options">Autres façons de nous rejoindre</span>}
      subtitle="Chaque demande arrive à l'équipe, qui l'étudie et vous répond."
    />
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {OPTIONS.map(({ id, icon, title, text, cta }) => (
        <li key={id}>
          <Card padding="lg" className="group flex h-full flex-col">
            <IconTile icon={icon} />
            <h3 className="mt-4 text-[17px] font-bold text-navy-900">{title}</h3>
            <p className="mt-1 flex-1 text-[14px] leading-relaxed text-ink-600">{text}</p>
            <Button
              variant="outline"
              className="mt-5 self-start"
              iconRight={<ArrowRight className="h-4 w-4" />}
              onClick={() => onChoose(id)}
            >
              {cta}
            </Button>
          </Card>
        </li>
      ))}
    </ul>
  </section>
);
