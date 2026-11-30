import React from "react";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { openCofounder } from "../pages/CofounderProfilePage";
import { ArrowRight } from "lucide-react";
import { useSystemConfig, type TeamMemberItem } from "@/config/system-config";
import { cardClass } from "@/shared/ui";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** Photo du membre ou initiales sur fond marine. */
const MemberPhoto: React.FC<{ member: TeamMemberItem; className?: string; textSize?: string }> = ({ member, className = "", textSize = "text-[40px]" }) =>
  member.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element -- URL libre saisie par l'administration (Cloudinary ou /images/team)
    <img src={member.avatar} alt={member.name} loading="lazy" referrerPolicy="no-referrer" className={`h-full w-full object-cover ${className || "object-top"}`} />
  ) : (
    <span className={`flex h-full w-full items-center justify-center bg-navy-900 font-display font-extrabold text-gold-500 ${textSize} ${className}`} aria-hidden="true">
      {initials(member.name)}
    </span>
  );

/** Sépare « Cofondateur — Fonction » en deux lignes. */
const splitRole = (role: string) => {
  const [title, ...rest] = role.split(/\s+—\s+/);
  return { title: rest.length ? title : "", detail: rest.length ? rest.join(" — ") : role };
};

/** Titre dont le dernier mot est mis en or (« Notre Équipe »). */
const TitleWithAccent: React.FC<{ text: string }> = ({ text }) => {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return <>{text}</>;
  return (
    <>
      {words.slice(0, -1).join(" ")} <span className="text-gold-500">{words[words.length - 1]}</span>
    </>
  );
};

/** Équipe fondatrice — données de `leadership` dans la configuration système (modifiable dans l'admin). */
export const PartnersCofounders: React.FC = () => {
  const { leadership } = useSystemConfig();
  const { navigate } = useSiteNav();
  const members = (leadership?.items ?? []).filter((m) => m.active !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (leadership?.enabled === false || members.length === 0) return null;

  return (
    <section aria-labelledby="eco-leadership">
      {/* En-tête : badge or, titre dont le dernier mot est en or, filet or */}
      <header className="mx-auto max-w-2xl text-center">
        {leadership.eyebrow && (
          <span className="inline-flex rounded-full bg-gold-500 px-4 py-1.5 text-[13px] font-bold text-navy-950">{leadership.eyebrow}</span>
        )}
        <h2 id="eco-leadership" className="mt-3 font-display text-[32px] font-extrabold leading-tight text-navy-900 sm:text-[40px]">
          <TitleWithAccent text={leadership.title || "Notre Équipe"} />
        </h2>
        {leadership.subtitle && <p className="mt-2 text-[15.5px] font-medium text-navy-800">{leadership.subtitle}</p>}
        <span className="mx-auto mt-4 block h-1 w-20 rounded-full bg-gold-500" aria-hidden="true" />
      </header>
      <ul className={`mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 ${members.length > 3 ? "lg:grid-cols-5" : "mx-auto max-w-4xl"}`}>
        {members.map((m) => {
          const { detail } = splitRole(m.role);
          return (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => openCofounder(m.id, navigate)}
                aria-label={`Voir la présentation de ${m.name}`}
                className={`${cardClass} group flex h-full w-full flex-col overflow-hidden text-left transition-all hover:-translate-y-1 hover:shadow-raised`}
              >
                <span className="block aspect-[4/5] overflow-hidden bg-ink-100">
                  <MemberPhoto member={m} className="object-top transition-transform duration-500 group-hover:scale-[1.03]" />
                </span>
                <span className="flex flex-1 flex-col p-4">
                  <span className="block text-[15px] font-bold text-navy-900">{m.name}</span>
                  <span className="mt-0.5 block text-[13px] font-semibold text-gold-700">{detail}</span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[12.5px] font-semibold text-navy-900 group-hover:text-gold-700">
                    Voir la présentation <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
