/**
 * Page « Partenaires & écosystème » : navigation interne, « Qui sommes-nous », « Nos partenaires »
 * (gérés dans Paramètres → Partenaires & ambassadeurs) et « Nos ambassadeurs » (ambassadeurs validés, données publiques).
 */
import React, { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, ExternalLink, Handshake, MapPin, ShieldCheck, Users } from "lucide-react";
import { isModuleOn, useSystemConfig, type EcosystemPartnerItem } from "@/config/system-config";
import { Button, Reveal, RevealItem, SectionHeading, cardClass } from "@/shared/ui";
import { ambassadorPath } from "@/domains/ambassadeurs";
import type { AmbassadorPublicCardDTO } from "@/services/api/contract/domains/ambassadors";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";

/* ---------------- Navigation interne ---------------- */

export const EcosystemNav: React.FC<{ items: { id: string; label: string }[] }> = ({ items }) => (
  <nav aria-label="Sections de la page" className="no-scrollbar sticky top-[72px] z-20 -mx-4 overflow-x-auto border-b border-ink-100 bg-white/95 px-4 py-2.5 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:shadow-card">
    <ul className="flex min-w-max gap-1.5">
      {items.map((it) => (
        <li key={it.id}>
          <a href={`#${it.id}`} className="inline-flex h-9 items-center rounded-full px-3.5 text-[13.5px] font-semibold text-navy-900 transition-colors hover:bg-gold-50 hover:text-gold-700">
            {it.label}
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

/* ---------------- Qui sommes-nous ---------------- */

const FACTS = [
  { icon: Handshake, title: "Un écosystème", text: "Solutions numériques, infrastructures, conseil, Academy, marketplace et boutique, réunis sur une plateforme." },
  { icon: ShieldCheck, title: "Des membres vérifiés", text: "Partenaires et ambassadeurs portent un badge officiel vérifiable par QR code." },
  { icon: Users, title: "Depuis le Sénégal", text: "Une équipe fondatrice sénégalaise, pour des projets pensés pour les réalités africaines." },
];

export const EcosystemAbout: React.FC<{ onLearnMore: () => void }> = ({ onLearnMore }) => {
  const text = useSystemConfig().ecosystem?.aboutText?.trim();
  return (
    <section id="eco-qui" aria-labelledby="eco-qui-title" className="scroll-mt-32">
      <Reveal>
        <SectionHeading
          title={<span id="eco-qui-title">Qui sommes-nous</span>}
          subtitle={
            text ||
            "SEN AURA TECH est une entreprise sénégalaise de services numériques. Autour d'elle, un réseau de partenaires, d'ambassadeurs, de formateurs et de professionnels vérifiés accompagne la transformation digitale des entreprises et des particuliers."
          }
        />
      </Reveal>
      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        {FACTS.map((f, i) => {
          const Icon = f.icon;
          return (
            <RevealItem key={f.title} index={i} className={`${cardClass} p-5`}>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-[16px] font-bold text-navy-900">{f.title}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-ink-600">{f.text}</p>
            </RevealItem>
          );
        })}
      </ul>
      <button type="button" onClick={onLearnMore} className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-navy-900 hover:text-gold-700">
        Notre histoire, notre mission <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </section>
  );
};

/* ---------------- Nos partenaires ---------------- */

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

const PartnerTile: React.FC<{ p: EcosystemPartnerItem }> = ({ p }) => {
  const body = (
    <>
      <span className="flex h-20 w-full items-center justify-center rounded-xl bg-white">
        {p.logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- logo choisi dans l'administration (Cloudinary)
          <img src={p.logo} alt={`Logo ${p.name}`} className="max-h-16 max-w-[80%] object-contain" />
        ) : (
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-900 text-[18px] font-extrabold text-gold-500">{initials(p.name)}</span>
        )}
      </span>
      <span className="mt-3 block text-[15px] font-bold text-navy-900">{p.name}</span>
      <span className="mt-0.5 block text-[12px] font-semibold uppercase tracking-wide text-gold-700">{p.category}</span>
      {p.description && <span className="mt-1.5 block text-[13px] leading-relaxed text-ink-600">{p.description}</span>}
      {p.website && (
        <span className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-navy-900">
          Site web <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      )}
    </>
  );
  const cls = `${cardClass} flex h-full flex-col items-center p-5 text-center transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-raised`;
  return p.website?.startsWith("https://") ? (
    <a href={p.website} target="_blank" rel="noopener noreferrer" className={cls}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
};

export const EcosystemPartners: React.FC<{ onBecomePartner: () => void }> = ({ onBecomePartner }) => {
  const eco = useSystemConfig().ecosystem;
  const partners = (eco?.partners || []).filter((p) => p.active !== false && p.name?.trim());
  return (
    <section id="eco-partenaires" aria-labelledby="eco-partenaires-title" className="scroll-mt-32">
      <Reveal>
        <SectionHeading title={<span id="eco-partenaires-title">{eco?.partnersTitle || "Nos partenaires"}</span>} subtitle={eco?.partnersSubtitle} />
      </Reveal>
      {partners.length > 0 ? (
        <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {partners.map((p, i) => (
            <RevealItem key={p.id} index={i}>
              <PartnerTile p={p} />
            </RevealItem>
          ))}
        </ul>
      ) : (
        <Reveal className={`${cardClass} mt-8 flex flex-col items-center p-8 text-center`}>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-50 text-gold-700">
            <Handshake className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-3 text-[17px] font-bold text-navy-900">Notre réseau de partenaires se construit</p>
          <p className="mt-1 max-w-lg text-[14px] text-ink-600">Entreprise, institution ou expert : rejoignez les premiers partenaires officiels de SEN AURA TECH.</p>
          <Button className="mt-4" variant="secondary" onClick={onBecomePartner}>
            Devenir partenaire
          </Button>
        </Reveal>
      )}
    </section>
  );
};

/* ---------------- Nos ambassadeurs ---------------- */

export const EcosystemAmbassadors: React.FC<{ onJoin: () => void }> = ({ onJoin }) => {
  const config = useSystemConfig();
  const eco = config.ecosystem;
  const [list, setList] = useState<AmbassadorPublicCardDTO[] | null>(null);
  const visible = eco?.showAmbassadors !== false && isModuleOn(config, "ambassadeurs");

  useEffect(() => {
    if (!visible) return;
    void ambassadorsApi.directory().then((res) => setList(res.ok ? res.data?.ambassadors || [] : []));
  }, [visible]);

  if (!visible) return null;
  return (
    <section id="eco-ambassadeurs" aria-labelledby="eco-ambassadeurs-title" className="scroll-mt-32">
      <Reveal>
        <SectionHeading
          title={<span id="eco-ambassadeurs-title">{eco?.ambassadorsTitle || "Nos ambassadeurs"}</span>}
          subtitle="Des apporteurs d'affaires officiels, partout au Sénégal. Chaque ambassadeur a une carte vérifiable : scannez son QR code ou ouvrez sa fiche."
        />
      </Reveal>
      {list === null ? (
        <p className="mt-6 text-[14px] text-ink-500">Chargement…</p>
      ) : list.length === 0 ? (
        <p className="mt-6 text-[14px] text-ink-600">Les premiers ambassadeurs seront présentés ici dès leur validation.</p>
      ) : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((a, i) => (
            <RevealItem key={a.matricule} index={i}>
              <a href={ambassadorPath(a.matricule)} className={`${cardClass} flex items-center gap-3 p-4 transition-colors hover:border-gold-300`}>
                {a.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- photo de la carte d'ambassadeur
                  <img src={a.photoUrl} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-2 ring-gold-500" />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-[15px] font-extrabold text-gold-500">{a.initials}</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 truncate text-[14.5px] font-bold text-navy-900">
                    {a.fullName} <BadgeCheck className="h-4 w-4 shrink-0 text-success-500" aria-label="Vérifié" />
                  </span>
                  <span className="flex items-center gap-1 text-[12.5px] text-ink-600">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {a.city} · {a.matricule}
                  </span>
                </span>
              </a>
            </RevealItem>
          ))}
        </ul>
      )}
      <button type="button" onClick={onJoin} className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-navy-900 hover:text-gold-700">
        Devenir ambassadeur <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </section>
  );
};
