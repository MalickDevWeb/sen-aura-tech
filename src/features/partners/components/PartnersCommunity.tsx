import React from "react";
import { Briefcase, GraduationCap, MessagesSquare, Users } from "lucide-react";
import { Button, SectionHeading, cardClass } from "@/shared/ui";
import { SocialPillsBar, WhatsAppIcon } from "@/shared/components/SocialCommunityPills";

const PERKS = [
  { title: "Entraide technique", text: "Questions, revues de code, partage d'outils.", Icon: MessagesSquare },
  { title: "Missions & emplois", text: "Offres freelance, stages et postes partagés en priorité.", Icon: Briefcase },
  { title: "Formations & événements", text: "Ateliers Academy, hackathons et Campus Tour.", Icon: GraduationCap },
];

/** Communauté SEN AURA : groupe WhatsApp officiel, dépôt de CV, réseaux sociaux. */
export const PartnersCommunity: React.FC<{ onJoinWhatsApp: () => void; onSubmitCv: () => void }> = ({
  onJoinWhatsApp,
  onSubmitCv,
}) => (
  <section aria-labelledby="eco-community" className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
    <div>
      <SectionHeading
        align="left"
        title={<span id="eco-community">La communauté SEN AURA</span>}
        subtitle="Développeurs, techniciens, étudiants et entrepreneurs : un réseau pour apprendre, collaborer et trouver des opportunités."
      />
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button icon={<WhatsAppIcon className="h-4 w-4" />} onClick={onJoinWhatsApp}>
          Rejoindre le groupe WhatsApp
        </Button>
        <Button variant="outline" icon={<Briefcase className="h-4 w-4" />} onClick={onSubmitCv}>
          Déposer mon CV
        </Button>
      </div>
      <p className="mt-6 text-[13px] font-semibold text-navy-900">Suivez-nous</p>
      <SocialPillsBar className="mt-2" />
    </div>

    <ul className="grid gap-3">
      {PERKS.map(({ title, text, Icon }) => (
        <li key={title} className={`${cardClass} flex items-start gap-4 p-5`}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy-900 text-gold-500">
            <Icon className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-[15px] font-bold text-navy-900">{title}</span>
            <span className="mt-0.5 block text-[13.5px] text-ink-600">{text}</span>
          </span>
        </li>
      ))}
      <li className="flex items-center gap-3 rounded-2xl bg-ink-50 p-4 text-[13px] text-ink-700">
        <Users className="h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
        Adhésion gratuite, ouverte à tous les profils du numérique.
      </li>
    </ul>
  </section>
);
