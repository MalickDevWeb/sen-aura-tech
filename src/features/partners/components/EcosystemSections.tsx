/**
 * Page « Partenaires & écosystème » : navigation interne, « Nos partenaires »
 * (gérés dans Paramètres → Partenaires & ambassadeurs) et « Nos ambassadeurs » (ambassadeurs validés, données publiques).
 */
import React, { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, Banknote, ExternalLink, Eye, Handshake, MapPin, QrCode, Sparkles } from "lucide-react";
import { isModuleOn, useSystemConfig, type EcosystemPartnerItem } from "@/config/system-config";
import { Button, Reveal, RevealItem, SectionHeading, cardClass } from "@/shared/ui";
import { ambassadorPath } from "@/domains/ambassadeurs";
import type { AmbassadorPublicCardDTO } from "@/services/api/contract/domains/ambassadors";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";

/* ---------------- Navigation interne (section en cours mise en avant) ---------------- */

export const EcosystemNav: React.FC<{ items: { id: string; label: string }[] }> = ({ items }) => {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    items.forEach((it) => {
      const el = document.getElementById(it.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [items]);
  return (
    <nav
      aria-label="Sections de la page"
      className="no-scrollbar sticky top-[72px] z-20 -mx-4 overflow-x-auto border-b border-ink-100 bg-white px-4 py-2.5 shadow-card sm:mx-0 sm:rounded-2xl sm:border"
    >
      <ul className="mx-auto flex w-max gap-1.5">
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              aria-current={active === it.id ? "location" : undefined}
              className={`inline-flex h-9 items-center whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-semibold transition-colors ${
                active === it.id ? "bg-navy-900 text-on-strong" : "text-navy-900 hover:bg-gold-50 hover:text-gold-700"
              }`}
            >
              {it.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};

/* ---------------- Chiffres du réseau (données réelles uniquement) ---------------- */

export const EcosystemStats: React.FC = () => {
  const config = useSystemConfig();
  const [amb, setAmb] = useState<AmbassadorPublicCardDTO[]>([]);
  useEffect(() => {
    if (isModuleOn(config, "ambassadeurs"))
      void ambassadorsApi.directory().then((r) => r.ok && setAmb(r.data?.ambassadors || []));
  }, [config]);
  const partners = (config.ecosystem?.partners || []).filter((p) => p.active !== false && p.name?.trim()).length;
  const cities = new Set(amb.map((a) => a.city).filter(Boolean)).size;
  const stats = [
    { value: partners, label: partners > 1 ? "partenaires officiels" : "partenaire officiel", icon: Handshake },
    { value: amb.length, label: amb.length > 1 ? "ambassadeurs vérifiés" : "ambassadeur vérifié", icon: BadgeCheck },
    { value: cities, label: cities > 1 ? "villes couvertes" : "ville couverte", icon: MapPin },
    { value: 5, label: "façons de nous rejoindre", icon: Sparkles },
  ].filter((x) => x.value > 0);
  return (
    <ul className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-3">
      {stats.map((x, i) => {
        const Icon = x.icon;
        return (
          <RevealItem
            key={x.label}
            index={i}
            className="flex flex-col items-center gap-2 rounded-2xl bg-navy-900 px-2 py-4 text-center sm:flex-row sm:gap-3 sm:px-5 sm:text-left"
          >
            <Icon className="h-6 w-6 shrink-0 text-gold-500" aria-hidden="true" />
            <span>
              <span className="block font-display text-[24px] font-extrabold leading-none text-on-strong sm:text-[28px]">
                {x.value}
              </span>
              <span className="mt-1 block text-[11.5px] font-medium leading-tight text-navy-100 sm:text-[12.5px]">
                {x.label}
              </span>
            </span>
          </RevealItem>
        );
      })}
    </ul>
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
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-900 text-[18px] font-extrabold text-gold-500">
            {initials(p.name)}
          </span>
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
        <SectionHeading
          title={<span id="eco-partenaires-title">{eco?.partnersTitle || "Nos partenaires"}</span>}
          subtitle={eco?.partnersSubtitle}
        />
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
        <Reveal className="mt-8 overflow-hidden rounded-[24px] bg-navy-900 p-6 sm:p-8 lg:p-10">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-3 py-1 text-[12.5px] font-bold text-navy-950">
                <Sparkles className="h-4 w-4" aria-hidden="true" /> Places de partenaires fondateurs
              </span>
              <p className="mt-4 font-display text-[24px] font-extrabold leading-tight text-on-strong sm:text-[28px]">
                Devenez l'un de nos premiers partenaires officiels
              </p>
              <p className="mt-2 text-[14.5px] leading-relaxed text-navy-100">
                Entreprise, institution, école ou expert : votre logo apparaît ici dès la validation de votre
                partenariat.
              </p>
              <Button
                className="mt-5"
                variant="secondary"
                icon={<Handshake className="h-4 w-4" />}
                onClick={onBecomePartner}
              >
                Devenir partenaire
              </Button>
            </div>
            <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {[
                {
                  icon: Eye,
                  title: "Visibilité",
                  text: "Votre logo et votre lien sur cette page, vus par nos clients.",
                },
                {
                  icon: QrCode,
                  title: "Badge officiel",
                  text: "Un badge avec QR code, vérifiable par vos propres clients.",
                },
                { icon: Banknote, title: "Commissions", text: "Rémunéré au résultat sur chaque projet apporté." },
              ].map((b) => {
                const Icon = b.icon;
                return (
                  <li key={b.title} className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
                    <Icon className="h-5 w-5 text-gold-500" aria-hidden="true" />
                    <p className="mt-2 text-[15px] font-bold text-on-strong">{b.title}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-navy-100">{b.text}</p>
                  </li>
                );
              })}
            </ul>
          </div>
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
        <p className="mt-6 text-[14px] text-ink-600">
          Les premiers ambassadeurs seront présentés ici dès leur validation.
        </p>
      ) : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((a, i) => (
            <RevealItem key={a.matricule} index={i}>
              <a
                href={ambassadorPath(a.matricule)}
                className={`${cardClass} flex items-center gap-3 p-4 transition-colors hover:border-gold-300`}
              >
                {a.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- photo de la carte d'ambassadeur
                  <img
                    src={a.photoUrl}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-xl object-cover ring-2 ring-gold-500"
                  />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-[15px] font-extrabold text-gold-500">
                    {a.initials}
                  </span>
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
      <button
        type="button"
        onClick={onJoin}
        className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-navy-900 hover:text-gold-700"
      >
        Devenir ambassadeur <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </section>
  );
};
