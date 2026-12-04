/** Avis & fiabilité (admin) : avis reçus par un professionnel, avec masquage / republication. */
import React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button, Dialog } from "@/shared/ui";
import { REVIEW_SUBJECT_LABELS } from "@/domains/avis";
import type { ReliabilityRowDTO, ReviewDTO } from "@/services/api/contract/domains/reviews";
import { StarRating } from "../Stars";

interface ReviewsDialogProps {
  open: ReliabilityRowDTO | null;
  onClose: () => void;
  list: ReviewDTO[];
  toggleReview: (r: ReviewDTO) => Promise<void>;
  /** Droit affiché (espace « Équipe ») : masquer / republier un avis (avis.avis × valider) */
  canModerate: boolean;
}

export const ReviewsDialog: React.FC<ReviewsDialogProps> = ({ open, onClose, list, toggleReview, canModerate }) => (
  <Dialog
    open={!!open}
    onClose={onClose}
    size="lg"
    title={open ? `Avis sur ${open.name}` : ""}
    description={open ? `${open.count} avis publiés · moyenne ${open.average.toLocaleString("fr-FR")} / 5` : undefined}
  >
    {list.length === 0 ? (
      <p className="text-[14px] text-ink-500">Chargement…</p>
    ) : (
      <ul className="divide-y divide-ink-100">
        {list.map((r) => (
          <li key={r.id} className={`py-3 ${r.status === "MASQUE" ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-navy-900">
                {r.authorName}{" "}
                <span className="font-normal text-ink-600">
                  · {REVIEW_SUBJECT_LABELS[r.subjectType]} : {r.subjectLabel}
                </span>
              </p>
              <span className="flex items-center gap-2">
                <StarRating value={r.rating} size={14} />
                {canModerate && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={r.status === "PUBLIE" ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    onClick={() => void toggleReview(r)}
                  >
                    {r.status === "PUBLIE" ? "Masquer" : "Republier"}
                  </Button>
                )}
              </span>
            </div>
            {r.comment && <p className="mt-1 text-[14px] text-ink-700">« {r.comment} »</p>}
            <p className="mt-1 text-[12px] text-ink-500">
              {new Date(r.createdAt).toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
              {r.status === "MASQUE" ? " · masqué (ne compte plus)" : ""}
            </p>
          </li>
        ))}
      </ul>
    )}
  </Dialog>
);
