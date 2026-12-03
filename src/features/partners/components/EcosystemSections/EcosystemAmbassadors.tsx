import React, { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import { isModuleOn, useSystemConfig } from "@/config/system-config";
import { Reveal, RevealItem, SectionHeading, cardClass } from "@/shared/ui";
import { ambassadorPath } from "@/domains/ambassadeurs";
import type { AmbassadorPublicCardDTO } from "@/services/api/contract/domains/ambassadors";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";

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
