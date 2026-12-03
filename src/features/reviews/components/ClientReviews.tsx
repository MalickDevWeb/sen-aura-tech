/**
 * Espace client : éléments terminés à noter (intervention, réservation, commande livrée, formation suivie)
 * et avis déjà donnés. `PendingReviewsCard` : rappel compact sur le tableau de bord.
 */
import React, { useCallback, useEffect, useState } from "react";
import { ArrowRight, MessageSquareHeart, Star } from "lucide-react";
import { Badge, Button, Card, CardHeader, EmptyState, Notice } from "@/shared/ui";
import { REVIEW_SUBJECT_LABELS, REVIEW_TARGET_LABELS } from "@/domains/avis";
import type { ReviewDTO, ReviewableItemDTO } from "@/services/api/contract/domains/reviews";
import { reviewsApi } from "@/services/api/endpoints/reviews";
import { ReviewDialog } from "./ReviewDialog";
import { StarRating } from "./Stars";

const fmt = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "";

function usePendingReviews() {
  const [items, setItems] = useState<ReviewableItemDTO[]>([]);
  const [mine, setMine] = useState<ReviewDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    const [p, m] = await Promise.all([reviewsApi.pending(), reviewsApi.mine()]);
    if (p.ok) setItems(p.data?.items || []);
    if (m.ok) setMine(m.data?.reviews || []);
    setLoading(false);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return { items, mine, loading, reload: load };
}

const ItemRow: React.FC<{ item: ReviewableItemDTO; onRate: () => void }> = ({ item, onRate }) => (
  <li className="flex flex-wrap items-center gap-3 py-3">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
      <Star className="h-5 w-5" aria-hidden="true" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block truncate font-semibold text-navy-900">{item.subjectLabel}</span>
      <span className="block text-[12.5px] text-ink-600">
        {REVIEW_SUBJECT_LABELS[item.subjectType]} · {REVIEW_TARGET_LABELS[item.targetRole]} : {item.targetName}
        {item.date ? ` · ${fmt(item.date)}` : ""}
      </span>
    </span>
    <Button size="sm" variant="secondary" icon={<Star className="h-4 w-4" />} onClick={onRate}>
      Noter
    </Button>
  </li>
);

/** Rappel sur le tableau de bord du client (masqué s'il n'y a rien à noter). */
export const PendingReviewsCard: React.FC<{ onSeeAll?: () => void }> = ({ onSeeAll }) => {
  const { items, reload } = usePendingReviews();
  const [current, setCurrent] = useState<ReviewableItemDTO | null>(null);
  if (!items.length) return null;
  return (
    <Card className="border-gold-300 bg-gold-50/40">
      <CardHeader
        title={
          // Mobile : le badge passe à la ligne plutôt que de couper le titre en deux
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 lg:flex-nowrap lg:gap-2">
            <MessageSquareHeart className="h-5 w-5 text-gold-700" aria-hidden="true" />{" "}
            <span className="whitespace-nowrap">Votre avis compte</span>
            <Badge tone="gold">{items.length} à noter</Badge>
          </span>
        }
        action={
          onSeeAll && (
            <button
              type="button"
              onClick={onSeeAll}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[13.5px] font-semibold text-navy-900 hover:text-gold-700"
            >
              Tout voir <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )
        }
      />
      <ul className="divide-y divide-ink-100">
        {items.slice(0, 3).map((it) => (
          <ItemRow key={`${it.subjectType}-${it.subjectId}`} item={it} onRate={() => setCurrent(it)} />
        ))}
      </ul>
      <ReviewDialog
        item={current}
        onClose={() => setCurrent(null)}
        onDone={() => {
          setCurrent(null);
          void reload();
        }}
      />
    </Card>
  );
};

/** Onglet « Mes avis » de l'espace client. */
export const ClientReviewsTab: React.FC = () => {
  const { items, mine, loading, reload } = usePendingReviews();
  const [current, setCurrent] = useState<ReviewableItemDTO | null>(null);
  const [notice, setNotice] = useState("");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-[24px] font-extrabold text-navy-900">Mes avis</h2>
        <p className="mt-1 text-[14px] text-ink-600">
          Notez les professionnels après chaque intervention, commande livrée ou formation suivie : vos avis nous aident
          à garder un réseau fiable.
        </p>
      </div>
      {notice && (
        <Notice tone="success" onClose={() => setNotice("")}>
          {notice}
        </Notice>
      )}

      <Card>
        <CardHeader title={`À noter${items.length ? ` (${items.length})` : ""}`} />
        {loading ? (
          <p className="text-[14px] text-ink-500">Chargement…</p>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Star className="h-5 w-5" />}
            title="Rien à noter pour le moment"
            text="Les interventions terminées, commandes livrées et formations suivies apparaîtront ici."
          />
        ) : (
          <ul className="divide-y divide-ink-100">
            {items.map((it) => (
              <ItemRow key={`${it.subjectType}-${it.subjectId}`} item={it} onRate={() => setCurrent(it)} />
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title={`Avis donnés${mine.length ? ` (${mine.length})` : ""}`} />
        {mine.length === 0 ? (
          <p className="text-[14px] text-ink-500">Vous n'avez pas encore donné d'avis.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {mine.map((r) => (
              <li key={r.id} className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-navy-900">
                    {r.targetName} <span className="font-normal text-ink-600">· {r.subjectLabel}</span>
                  </p>
                  <StarRating value={r.rating} />
                </div>
                {r.comment && <p className="mt-1 text-[14px] text-ink-700">« {r.comment} »</p>}
                <p className="mt-1 text-[12px] text-ink-500">
                  {fmt(r.createdAt)}
                  {r.status === "MASQUE" ? " · masqué par la modération" : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ReviewDialog
        item={current}
        onClose={() => setCurrent(null)}
        onDone={() => {
          setCurrent(null);
          setNotice("Merci ! Votre avis est publié.");
          void reload();
        }}
      />
    </div>
  );
};
