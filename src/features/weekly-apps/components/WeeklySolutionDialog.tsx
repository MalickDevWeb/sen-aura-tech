import React, { useEffect, useState } from "react";
import { Clock, ExternalLink, FileText, Github, Lightbulb, TrendingUp } from "lucide-react";
import type { ShowcaseProgramItem } from "@/config/system-config";
import { Badge, Button, Dialog, StatusBadge, buttonClass } from "@/shared/ui";
import { ShareRow } from "@/shared/components/ShareButtons";
import { pathForTab, SITE_ORIGIN } from "@/shared/routes";
import { solutionImages, weeklyStatus } from "../status";

const solutionUrl = (id: string) => `${SITE_ORIGIN}${pathForTab("une_semaine_une_solution", { solution: id })}`;

interface WeeklySolutionDialogProps {
  item: ShowcaseProgramItem | null;
  onClose: () => void;
  onRequestQuote: (item: ShowcaseProgramItem) => void;
}

/** Fiche détaillée d'une solution : galerie, problème, solution, technologies, liens. */
export const WeeklySolutionDialog: React.FC<WeeklySolutionDialogProps> = ({ item, onClose, onRequestQuote }) => {
  const [active, setActive] = useState(0);
  useEffect(() => setActive(0), [item?.id]);

  if (!item) return null;
  const images = solutionImages(item);
  const status = weeklyStatus(item.status);

  return (
    <Dialog
      open
      onClose={onClose}
      size="xl"
      title={item.title}
      description={item.codename}
      footer={
        <>
          {item.demoUrl && (
            <a href={item.demoUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("outline")}>
              <ExternalLink className="h-4 w-4" /> Voir la démo
            </a>
          )}
          <Button variant="secondary" icon={<FileText className="h-4 w-4" />} onClick={() => onRequestQuote(item)}>
            Demander une solution similaire
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="navy">Semaine {item.weekNumber}</Badge>
        {item.category && <Badge tone="neutral">{item.category}</Badge>}
        <StatusBadge status={status.key} label={status.label} />
        {item.githubOpenSource && (
          <Badge tone="neutral">
            <Github className="h-3.5 w-3.5" aria-hidden="true" /> Open source
          </Badge>
        )}
      </div>

      {images.length > 0 && (
        <div className="mt-5">
          <div className="aspect-[2/1] overflow-hidden rounded-2xl bg-ink-100">
            {/* eslint-disable-next-line @next/next/no-img-element -- image saisie par l'administration (URL libre) */}
            <img
              src={images[active]}
              alt={`${item.title} — visuel ${active + 1}`}
              className="h-full w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <ul className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Galerie">
              {images.map((src, i) => (
                <li key={src} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={`Afficher le visuel ${i + 1}`}
                    aria-pressed={i === active}
                    className={`block h-16 w-24 overflow-hidden rounded-xl border-2 ${i === active ? "border-gold-500" : "border-transparent opacity-70 hover:opacity-100"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- miniature */}
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-2xl bg-ink-50 p-4">
          <Clock className="h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
          <div>
            <dt className="text-[12px] text-ink-600">Durée du sprint</dt>
            <dd className="text-[15px] font-bold text-navy-900">
              {item.durationDays ? `${item.durationDays} jours` : "—"}
            </dd>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-ink-50 p-4">
          <TrendingUp className="h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
          <div>
            <dt className="text-[12px] text-ink-600">Impact mesuré</dt>
            <dd className="text-[15px] font-bold text-navy-900">{item.impactMetric || "—"}</dd>
          </div>
        </div>
      </dl>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <section>
          <h3 className="text-[14px] font-bold text-navy-900">Le problème</h3>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-700">{item.problemStatement}</p>
        </section>
        <section>
          <h3 className="flex items-center gap-1.5 text-[14px] font-bold text-navy-900">
            <Lightbulb className="h-4 w-4 text-gold-600" aria-hidden="true" /> La solution livrée
          </h3>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-700">{item.solutionDelivered}</p>
        </section>
      </div>

      {item.technologies?.length > 0 && (
        <section className="mt-5">
          <h3 className="text-[14px] font-bold text-navy-900">Technologies</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {item.technologies.map((t) => (
              <li
                key={t}
                className="rounded-full border border-ink-200 px-3 py-1 text-[12.5px] font-semibold text-navy-900"
              >
                {t}
              </li>
            ))}
          </ul>
        </section>
      )}

      <ShareRow
        className="mt-5 border-t border-ink-100 pt-4"
        url={solutionUrl(item.id)}
        subject={`la solution « ${item.title} »`}
        text={`${item.title} — programme 1 Semaine = 1 Application par SEN AURA TECH :`}
      />
    </Dialog>
  );
};
