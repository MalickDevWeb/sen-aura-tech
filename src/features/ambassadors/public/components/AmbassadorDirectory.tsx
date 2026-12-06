import React, { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import { ambassadorsApi, type AmbassadorPublicCardDTO } from "@/services/api/endpoints/ambassadors";
import { Dialog, SectionHeading, cardClass } from "@/shared/ui";
import { VerifiedAmbassadorCard } from "./VerifiedAmbassadorCard";

interface AmbassadorDirectoryProps {
  onOpenQuoteModal?: () => void;
}

/**
 * Annuaire public des ambassadeurs validés sur `/ambassadeurs` : permet de voir les ambassadeurs actifs et
 * d'ouvrir leur carte officielle complète sans saisir leur matricule, et sans écraser un parrain déjà mémorisé.
 */
export const AmbassadorDirectory: React.FC<AmbassadorDirectoryProps> = ({ onOpenQuoteModal }) => {
  const [list, setList] = useState<AmbassadorPublicCardDTO[] | null>(null);
  const [selected, setSelected] = useState<AmbassadorPublicCardDTO | null>(null);

  useEffect(() => {
    let alive = true;
    void ambassadorsApi.directory().then((res) => {
      if (!alive) return;
      const items = res.ok ? (res.data?.ambassadors ?? []).filter((a) => a.active) : [];
      setList(items);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!list || list.length === 0) return null;

  return (
    <section aria-labelledby="amb-directory-title">
      <SectionHeading
        align="left"
        title={<span id="amb-directory-title">Nos ambassadeurs officiels</span>}
        subtitle="Des apporteurs d'affaires validés partout au Sénégal. Touchez une carte pour afficher la fiche complète."
      />

      <ul className="no-scrollbar -mx-4 mt-6 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {list.map((a) => (
          <li key={a.matricule} className="w-[256px] shrink-0 snap-start sm:w-auto">
            <button
              type="button"
              onClick={() => setSelected(a)}
              className={`${cardClass} group flex h-full w-full flex-col overflow-hidden text-left transition-all hover:border-gold-400 active:bg-ink-50`}
            >
              <span className="flex items-center justify-between gap-2 bg-navy-900 px-3.5 py-2 text-[11.5px] font-bold uppercase tracking-[0.06em] text-gold-400">
                <span>Ambassadeur officiel</span>
                <BadgeCheck className="h-4 w-4 shrink-0 text-gold-400" aria-label="Vérifié" />
              </span>

              <span className="flex flex-1 items-center gap-3 p-3.5">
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
                  <span className="block truncate text-[14.5px] font-bold text-navy-900">{a.fullName}</span>
                  <span className="mt-0.5 flex items-center gap-1 truncate text-[12.5px] text-ink-600">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
                    {a.city || "Sénégal"}
                  </span>
                </span>
              </span>

              <span className="flex items-center justify-between border-t border-ink-100 px-3.5 py-2.5 text-[12.5px] font-semibold text-gold-700">
                <span>Voir la carte</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={!!selected}
        onClose={() => setSelected(null)}
        bare
        size="xl"
        closeTone="light"
        ariaLabel={selected ? `Carte officielle de ${selected.fullName}` : "Carte officielle"}
      >
        {selected && (
          <VerifiedAmbassadorCard
            card={selected}
            attributeVisit={false}
            onOpenQuoteModal={
              onOpenQuoteModal
                ? () => {
                    setSelected(null);
                    onOpenQuoteModal();
                  }
                : undefined
            }
          />
        )}
      </Dialog>
    </section>
  );
};
