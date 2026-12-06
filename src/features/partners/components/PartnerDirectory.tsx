import React, { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import type { PartnerPublicCardDTO } from "@/services/api/contract/domains/quotes";
import { partnersApi } from "@/services/api/endpoints/partners";
import { Dialog, SectionHeading, cardClass } from "@/shared/ui";
import { VerifiedPartner } from "./PartnerVerification";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/**
 * Annuaire public des partenaires officiels validés sur `/ecosysteme` : permet de voir les partenaires actifs et
 * d'ouvrir leur fiche officielle vérifiée sans avoir à saisir leur numéro `PART-…`.
 */
export const PartnerDirectory: React.FC = () => {
  const [list, setList] = useState<PartnerPublicCardDTO[] | null>(null);
  const [selected, setSelected] = useState<PartnerPublicCardDTO | null>(null);

  useEffect(() => {
    let alive = true;
    void partnersApi.directory().then((res) => {
      if (!alive) return;
      const items = res.ok ? (res.data?.partners ?? []).filter((p) => p.active) : [];
      setList(items);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!list || list.length === 0) return null;

  return (
    <section aria-labelledby="partner-directory-title" className="scroll-mt-32">
      <SectionHeading
        align="left"
        title={<span id="partner-directory-title">Nos partenaires officiels vérifiés</span>}
        subtitle="Des entreprises et experts validés par SEN AURA TECH. Touchez une carte pour afficher la fiche officielle."
      />

      <ul className="no-scrollbar -mx-4 mt-6 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {list.map((p) => {
          const title = p.companyName || p.contactName;
          return (
            <li key={p.partnerId} className="w-[264px] shrink-0 snap-start sm:w-auto">
              <button
                type="button"
                onClick={() => setSelected(p)}
                className={`${cardClass} group flex h-full w-full flex-col overflow-hidden text-left transition-all hover:border-gold-400 active:bg-ink-50`}
              >
                <span className="flex items-center justify-between gap-2 bg-navy-900 px-3.5 py-2 text-[11.5px] font-bold uppercase tracking-[0.06em] text-gold-400">
                  <span>Partenaire officiel</span>
                  <BadgeCheck className="h-4 w-4 shrink-0 text-gold-400" aria-label="Vérifié" />
                </span>

                <span className="flex flex-1 items-center gap-3 p-3.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-[15px] font-extrabold text-gold-500">
                    {initials(title)}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-bold text-navy-900">{title}</span>
                    {p.companyName && p.contactName && p.companyName !== p.contactName && (
                      <span className="block truncate text-[12.5px] text-ink-700">{p.contactName}</span>
                    )}
                    <span className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-ink-600">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
                      {p.city || "Sénégal"}
                      {p.partnershipType ? ` · ${p.partnershipType}` : ""}
                    </span>
                  </span>
                </span>

                <span className="flex items-center justify-between border-t border-ink-100 px-3.5 py-2.5 text-[12.5px] font-semibold text-gold-700">
                  <span>Voir la fiche officielle</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <Dialog
        open={!!selected}
        onClose={() => setSelected(null)}
        bare
        size="lg"
        closeTone="light"
        ariaLabel={
          selected ? `Fiche officielle de ${selected.companyName || selected.contactName}` : "Fiche officielle"
        }
      >
        {selected && <VerifiedPartner card={selected} />}
      </Dialog>
    </section>
  );
};
