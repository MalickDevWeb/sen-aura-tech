import React from "react";
import { Users } from "lucide-react";
import { HIGHLIGHT_ICONS, type parseHighlight } from "../../components/cofounder/helpers";

/** Chiffres clés « Quelques Réalisations » (3 au plus). */
export const CofounderHighlights: React.FC<{ highlights: ReturnType<typeof parseHighlight>[] }> = ({ highlights }) => (
  <section aria-labelledby="cofondateur-realisations" className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
    <div className="grid gap-5 rounded-[24px] bg-white p-6 shadow-card ring-1 ring-ink-100 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-ink-100">
      <div className="flex items-center gap-4">
        <Users className="h-10 w-10 shrink-0 text-navy-900" aria-hidden="true" />
        <div>
          <h2 id="cofondateur-realisations" className="font-display text-[19px] font-extrabold text-navy-900">
            Quelques Réalisations
          </h2>
          <p className="text-[13.5px] text-navy-700">
            Un engagement constant pour l'éducation, l'innovation et l'impact social.
          </p>
        </div>
      </div>
      {highlights.slice(0, 3).map((h, i) => {
        const Icon = HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length];
        return (
          <div key={h.value + h.label} className="flex items-center gap-4 lg:pl-6">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-navy-50">
              <Icon className="h-6 w-6 text-navy-900" aria-hidden="true" />
            </span>
            <p>
              <span className="block font-display text-[22px] font-extrabold leading-tight text-navy-900">
                {h.value}
              </span>
              <span className="text-[13.5px] text-ink-600">{h.label}</span>
            </p>
          </div>
        );
      })}
    </div>
  </section>
);
