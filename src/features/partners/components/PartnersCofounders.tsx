import React, { useState } from "react";
import { ArrowRight, Linkedin, Mail, MessageCircle, Phone, Quote } from "lucide-react";
import { useSystemConfig, type TeamMemberItem } from "@/config/system-config";
import { Badge, Dialog, SectionHeading, buttonClass, cardClass } from "@/shared/ui";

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

/** Présentation complète d'un membre (ouverte au clic sur sa carte). */
const MemberDialog: React.FC<{ member: TeamMemberItem | null; onClose: () => void }> = ({ member, onClose }) => {
  if (!member) return null;
  const { title, detail } = splitRole(member.role);
  const whatsapp = member.phone ? `https://wa.me/${member.phone.replace(/\D/g, "")}` : "";
  const hasContact = member.linkedin || member.email || member.phone;

  return (
    <Dialog open={!!member} onClose={onClose} size="xl" bare ariaLabel={`Présentation de ${member.name}`}>
      {/* Grand écran : hauteur fixe, photo entière à gauche, seul le texte défile à droite */}
      <div className="grid md:h-[min(86dvh,720px)] md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="h-[340px] bg-ink-100 sm:h-[420px] md:h-full">
          <MemberPhoto member={member} textSize="text-[72px]" className="object-[50%_18%]" />
        </div>

        <div className="no-scrollbar space-y-5 p-6 sm:p-8 md:overflow-y-auto md:overscroll-contain">
          <div className="pr-8">
            {title && <Badge tone="gold">{title}</Badge>}
            <h2 className="mt-2 font-display text-[26px] font-extrabold leading-tight text-navy-900">{member.name}</h2>
            <p className="mt-1 text-[15px] font-semibold text-gold-700">{detail}</p>
          </div>

          {member.quote && (
            <blockquote className="flex gap-3 rounded-2xl bg-ink-50 p-4 text-[14.5px] italic leading-relaxed text-navy-900">
              <Quote className="h-5 w-5 shrink-0 text-gold-500" aria-hidden="true" />
              <span>{member.quote}</span>
            </blockquote>
          )}

          {member.bio && (
            <div>
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-500">Présentation</h3>
              <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-ink-700">{member.bio}</p>
            </div>
          )}

          {!!member.expertises?.length && (
            <div>
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-500">Domaines d'expertise</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {member.expertises.map((e) => (
                  <li key={e}>
                    <Badge tone="navy">{e}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {member.focus && (
            <div>
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-500">Missions</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-700">{member.focus}</p>
            </div>
          )}

          {!!member.achievements?.length && (
            <div>
              <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-500">Parcours & réalisations</h3>
              <ul className="mt-2 space-y-1.5">
                {member.achievements.map((a) => (
                  <li key={a} className="flex gap-2 text-[14px] text-ink-700">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" aria-hidden="true" />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {hasContact && (
            <div className="flex flex-wrap gap-2 border-t border-ink-100 pt-5">
              {member.linkedin && (
                <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "sm")}>
                  <Linkedin className="h-4 w-4" /> LinkedIn
                </a>
              )}
              {member.email && (
                <a href={`mailto:${member.email}`} className={buttonClass("outline", "sm")}>
                  <Mail className="h-4 w-4" /> E-mail
                </a>
              )}
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "sm")}>
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              )}
              {member.phone && (
                <a href={`tel:${member.phone.replace(/\s/g, "")}`} className={buttonClass("ghost", "sm")}>
                  <Phone className="h-4 w-4" /> {member.phone}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
};

/** Équipe fondatrice — données de `leadership` dans la configuration système (modifiable dans l'admin). */
export const PartnersCofounders: React.FC = () => {
  const { leadership } = useSystemConfig();
  const [selected, setSelected] = useState<TeamMemberItem | null>(null);
  const members = (leadership?.items ?? []).filter((m) => m.active !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (leadership?.enabled === false || members.length === 0) return null;

  return (
    <section aria-labelledby="eco-leadership">
      <SectionHeading title={<span id="eco-leadership">{leadership.title || "L'équipe fondatrice"}</span>} subtitle={leadership.subtitle} />
      <ul className={`mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 ${members.length > 3 ? "lg:grid-cols-5" : "mx-auto max-w-4xl"}`}>
        {members.map((m) => {
          const { detail } = splitRole(m.role);
          return (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setSelected(m)}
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

      <MemberDialog member={selected} onClose={() => setSelected(null)} />
    </section>
  );
};
