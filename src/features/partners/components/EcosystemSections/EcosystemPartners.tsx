import React from "react";
import { Banknote, ExternalLink, Eye, Handshake, QrCode, Sparkles } from "lucide-react";
import { useSystemConfig, type EcosystemPartnerItem } from "@/config/system-config";
import { Button, Reveal, RevealItem, SectionHeading, cardClass } from "@/shared/ui";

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
