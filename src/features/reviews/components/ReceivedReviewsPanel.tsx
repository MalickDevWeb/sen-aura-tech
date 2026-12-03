/** Prestataire, vendeur, formateur : note moyenne, indice de fiabilité et avis reçus (auteur limité au nom). */
import React, { useEffect, useState } from "react";
import { MessageSquareQuote, ShieldCheck } from "lucide-react";
import { Badge, Card, CardHeader, EmptyState, type BadgeTone } from "@/shared/ui";
import { RELIABILITY_LABELS, REVIEW_CRITERIA, REVIEW_SUBJECT_LABELS, type ReliabilityLevel } from "@/domains/avis";
import type { ReliabilitySummaryDTO, ReviewDTO } from "@/services/api/contract/domains/reviews";
import { reviewsApi } from "@/services/api/endpoints/reviews";
import { StarRating } from "./Stars";

export const LEVEL_TONE: Record<ReliabilityLevel, BadgeTone> = {
  FIABLE: "success",
  NOUVEAU: "neutral",
  A_SURVEILLER: "warning",
  RISQUE: "danger",
};

const TIPS: Record<ReliabilityLevel, string> = {
  NOUVEAU: "Vos premiers avis arrivent : soignez chaque prestation, ils comptent beaucoup.",
  FIABLE: "Excellent travail : vos clients vous recommandent.",
  A_SURVEILLER: "Quelques retours mitigés : lisez-les et améliorez les points cités (ponctualité, communication…).",
  RISQUE: "Plusieurs avis négatifs : notre équipe peut vous contacter. Améliorez vite les points signalés.",
};

export const ReceivedReviewsPanel: React.FC = () => {
  const [reviews, setReviews] = useState<ReviewDTO[]>([]);
  const [summary, setSummary] = useState<ReliabilitySummaryDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void reviewsApi.received().then((res) => {
      if (res.ok) {
        setReviews(res.data?.reviews || []);
        setSummary(res.data?.summary || null);
      }
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-[24px] font-extrabold text-navy-900">Avis clients</h2>
        <p className="mt-1 text-[14px] text-ink-600">
          Les notes laissées par vos clients après chaque prestation. Elles sont visibles par l'équipe SEN AURA TECH.
        </p>
      </div>

      {summary && (
        <Card>
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="font-display text-[44px] font-extrabold leading-none text-navy-900">
                {summary.count ? summary.average.toLocaleString("fr-FR") : "—"}
              </p>
              <StarRating value={summary.average} size={18} className="mt-2" />
              <p className="mt-1 text-[13px] text-ink-600">{summary.count} avis</p>
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-[15px] font-bold text-navy-900">
                <ShieldCheck className="h-5 w-5 text-gold-600" aria-hidden="true" /> Indice de fiabilité{" "}
                <Badge tone={LEVEL_TONE[summary.level]}>{RELIABILITY_LABELS[summary.level]}</Badge>
              </p>
              <p className="mt-1 text-[14px] text-ink-600">{TIPS[summary.level]}</p>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Derniers avis" />
        {loading ? (
          <p className="text-[14px] text-ink-500">Chargement…</p>
        ) : reviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquareQuote className="h-5 w-5" />}
            title="Aucun avis pour le moment"
            text="Vos clients pourront vous noter dès qu'une prestation sera terminée."
          />
        ) : (
          <ul className="divide-y divide-ink-100">
            {reviews.map((r) => (
              <li key={r.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-navy-900">
                    {r.authorName}{" "}
                    <span className="font-normal text-ink-600">
                      · {REVIEW_SUBJECT_LABELS[r.subjectType]} : {r.subjectLabel}
                    </span>
                  </p>
                  <StarRating value={r.rating} />
                </div>
                {r.comment && <p className="mt-1.5 text-[14px] leading-relaxed text-ink-700">« {r.comment} »</p>}
                {r.criteria && Object.keys(r.criteria).length > 0 && (
                  <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-ink-600">
                    {REVIEW_CRITERIA[r.subjectType]
                      .filter((c) => r.criteria?.[c.key])
                      .map((c) => (
                        <span key={c.key}>
                          {c.label} : <strong className="text-navy-900">{r.criteria![c.key]}/5</strong>
                        </span>
                      ))}
                  </p>
                )}
                <p className="mt-1 text-[12px] text-ink-500">
                  {new Date(r.createdAt).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};
