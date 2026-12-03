import React from "react";
import { ArrowRight, Linkedin, PlayCircle, Quote, UserRound } from "lucide-react";
import type { TeamMemberItem } from "@/config/system-config";
import { buttonClass } from "@/shared/ui";
import { AfricaOutline } from "../../components/AfricaOutline";
import { firstParagraph, splitName, splitRole } from "../../components/cofounder/helpers";

/** Héros : photo, nom, sous-titre, présentation courte, boutons et citation. */
export const CofounderHero: React.FC<{ member: TeamMemberItem }> = ({ member }) => {
  const { title: roleTitle, detail: roleDetail } = splitRole(member.role);
  const [firstNames, lastName] = splitName(member.name);
  const tagline = member.tagline || roleDetail;
  const intro = firstParagraph(member.bio) || member.focus;
  const introHtml = intro.startsWith(member.name) ? (
    <>
      <strong className="font-bold text-navy-900">{member.name}</strong>
      {intro.slice(member.name.length)}
    </>
  ) : (
    intro
  );

  const scrollToStory = () =>
    document.getElementById("cofondateur-parcours")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <section aria-labelledby="cofondateur-nom" className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-[28px] bg-white shadow-card ring-1 ring-ink-100">
        {/* Carte de l'Afrique en filigrane */}
        <AfricaOutline className="pointer-events-none absolute -right-6 top-6 hidden h-[340px] w-[340px] text-gold-500 opacity-[0.07] lg:block" />
        {/* Bureau : le héros occupe tout le premier écran (sous l'en-tête) */}
        <div className="relative grid lg:min-h-[calc(100svh-9.5rem)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.45fr)_minmax(0,0.6fr)]">
          {/* Photo : portrait rond sur panneau marine, anneau or (comme sur la maquette) */}
          <div className="relative flex min-h-[340px] items-end justify-center overflow-hidden bg-navy-900 pt-10 sm:min-h-[420px] lg:min-h-[480px] lg:items-center lg:pt-0">
            <span className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-navy-800" aria-hidden="true" />
            <span className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-navy-800/70" aria-hidden="true" />
            <span className="absolute left-5 top-6 grid grid-cols-5 gap-1.5 opacity-50" aria-hidden="true">
              {Array.from({ length: 25 }).map((_, i) => (
                <span key={i} className="h-1 w-1 rounded-full bg-gold-400" />
              ))}
            </span>
            <div className="relative mb-[-12%] aspect-square w-[78%] max-w-[380px] rounded-full bg-gold-500 p-2.5 shadow-raised lg:mb-0 lg:w-[84%]">
              <div className="h-full w-full overflow-hidden rounded-full bg-navy-800 ring-4 ring-navy-900">
                {member.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- photo configurée dans l'administration (Cloudinary ou /images/team)
                  <img src={member.avatar} alt={member.name} className="h-full w-full object-cover object-[50%_12%]" />
                ) : (
                  <span className="flex h-full items-center justify-center font-display text-[96px] font-extrabold text-gold-500">
                    {firstNames[0]}
                    {lastName[0]}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Identité (centrée verticalement sur le premier écran) */}
          <div className="relative flex flex-col items-start justify-center px-6 py-8 sm:px-10 lg:py-12">
            <span className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-3.5 py-1.5 text-[13px] font-bold text-navy-950">
              <UserRound className="h-4 w-4" aria-hidden="true" /> {roleTitle.replace(/^Co-?f/i, "Co-f")}
            </span>
            <h1
              id="cofondateur-nom"
              className="mt-4 font-display text-[36px] font-extrabold leading-[1.05] tracking-tight text-navy-900 sm:text-[48px] lg:text-[56px]"
            >
              {firstNames} <span className="text-gold-700">{lastName}</span>
            </h1>
            <p className="mt-3 text-[16px] font-bold text-navy-900 sm:text-[18px]">{tagline}</p>
            <span className="mt-3 block h-1 w-16 rounded-full bg-gold-500" aria-hidden="true" />
            {intro && <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-700">{introHtml}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" onClick={scrollToStory} className={buttonClass("secondary", "md", "gap-2")}>
                Découvrir son parcours <ArrowRight className="h-4 w-4" />
              </button>
              {member.videoUrl ? (
                <a
                  href={member.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass("outline", "md", "gap-2")}
                >
                  <PlayCircle className="h-5 w-5" /> Voir la vidéo
                </a>
              ) : member.linkedin ? (
                <a
                  href={member.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass("outline", "md", "gap-2")}
                >
                  <Linkedin className="h-4 w-4" /> LinkedIn
                </a>
              ) : null}
            </div>
          </div>

          {/* Citation */}
          {member.quote && (
            <div className="relative flex items-center px-6 pb-8 sm:px-10 lg:px-6 lg:pb-0">
              <figure className="relative">
                <Quote className="h-9 w-9 -scale-x-100 fill-gold-500 text-gold-500" aria-hidden="true" />
                <blockquote className="mt-2 font-display text-[19px] font-bold italic leading-snug text-navy-900 lg:text-[21px]">
                  {member.quote}
                </blockquote>
                <span className="mt-3 block h-1 w-20 rounded-full bg-gold-500" aria-hidden="true" />
              </figure>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
