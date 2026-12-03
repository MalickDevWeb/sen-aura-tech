/**
 * Laisser un avis : note globale (obligatoire), notes par critère (facultatives), commentaire.
 * Même schéma de validation que le serveur (reviewCreateSchema) : commentaire sans HTML, 600 caractères max.
 */
import React, { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { Button, Dialog, Notice, Textarea } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { REVIEW_COMMENT_MAX, REVIEW_CRITERIA, REVIEW_SUBJECT_LABELS, REVIEW_TARGET_LABELS } from "@/domains/avis";
import { reviewCreateSchema, type ReviewableItemDTO } from "@/services/api/contract/domains/reviews";
import { reviewsApi } from "@/services/api/endpoints/reviews";
import { StarInput } from "./Stars";

export const ReviewDialog: React.FC<{ item: ReviewableItemDTO | null; onClose: () => void; onDone: () => void }> = ({
  item,
  onClose,
  onDone,
}) => {
  const [rating, setRating] = useState(0);
  const [criteria, setCriteria] = useState<Record<string, number>>({});
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(reviewCreateSchema);

  useEffect(() => {
    setRating(0);
    setCriteria({});
    setComment("");
    setError("");
  }, [item?.subjectId]);

  if (!item) return null;

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    void submit(
      {
        subjectType: item.subjectType,
        subjectId: item.subjectId,
        rating,
        criteria: Object.keys(criteria).length ? criteria : undefined,
        comment: comment.trim() || undefined,
      },
      async (data) => {
        setSending(true);
        try {
          const res = await reviewsApi.create(data);
          if (!res.ok) {
            setServerErrors((res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors);
            setError(res.error || "Votre avis n'a pas pu être enregistré.");
            return;
          }
          onDone();
        } finally {
          setSending(false);
        }
      },
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="md"
      title={`Noter ${item.targetName}`}
      description={`${REVIEW_SUBJECT_LABELS[item.subjectType]} : ${item.subjectLabel} · ${REVIEW_TARGET_LABELS[item.targetRole]}`}
    >
      <form onSubmit={send} noValidate className="space-y-5">
        <StarInput
          label="Votre note globale"
          value={rating}
          error={errors.rating}
          onChange={(v) => {
            setRating(v);
            clearError("rating");
          }}
        />
        <div className="grid gap-3 rounded-2xl bg-ink-50 p-4 sm:grid-cols-3">
          {REVIEW_CRITERIA[item.subjectType].map((c) => (
            <StarInput
              key={c.key}
              label={c.label}
              size={20}
              value={criteria[c.key] || 0}
              onChange={(v) => setCriteria((x) => ({ ...x, [c.key]: v }))}
            />
          ))}
        </div>
        <Textarea
          label="Votre commentaire (facultatif)"
          name="comment"
          rows={4}
          maxLength={REVIEW_COMMENT_MAX}
          value={comment}
          error={errors.comment}
          hint={`${comment.length} / ${REVIEW_COMMENT_MAX} — votre avis aide les autres clients et notre équipe qualité.`}
          onChange={(e) => {
            setComment(e.target.value);
            clearError("comment");
          }}
        />
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" variant="secondary" loading={sending} icon={<Send className="h-4 w-4" />}>
            Publier mon avis
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
