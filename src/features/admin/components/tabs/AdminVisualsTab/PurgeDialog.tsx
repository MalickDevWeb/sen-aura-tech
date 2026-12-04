/** Suppression définitive d'un brouillon : réservée à l'ADMIN, confirmée par son code PIN. */
import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { SITE_VISUAL_MSG, siteVisualSlot } from "@/domains/contenu";
import type { VisualDraftDTO } from "@/services/api/contract/domains/site-visuals";
import { Button, Dialog, Notice, PinInput } from "@/shared/ui";
import type { PurgeOutcome } from "./useVisualsAdmin";
import { VisualPreview } from "./VisualPreview";

const messageFor = (r: PurgeOutcome) =>
  r.status === 401
    ? SITE_VISUAL_MSG.pinWrong
    : r.status === 429
      ? SITE_VISUAL_MSG.pinLocked
      : r.status === 403
        ? SITE_VISUAL_MSG.adminOnly
        : r.error || "Suppression impossible. Réessayez.";

export const PurgeDialog: React.FC<{
  draft: VisualDraftDTO | null;
  onClose: () => void;
  onConfirm: (draft: VisualDraftDTO, pin: string) => Promise<PurgeOutcome>;
}> = ({ draft, onClose, onConfirm }) => {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [sending, setSending] = useState(false);
  const slot = draft ? siteVisualSlot(draft.slot) : undefined;

  const close = () => {
    setPin("");
    setError(null);
    setLocked(false);
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!/^\d{4}$/.test(pin)) return setError(SITE_VISUAL_MSG.pinRequired);
    setSending(true);
    const res = await onConfirm(draft, pin);
    setSending(false);
    if (res.ok) return close();
    setPin("");
    setLocked(res.status === 429);
    setError(messageFor(res));
  };

  return (
    <Dialog
      open={!!draft}
      onClose={close}
      size="md"
      title="Supprimer définitivement ?"
      description="Le visuel sera effacé du stockage : il ne pourra plus être remis en place."
    >
      {draft && (
        <form onSubmit={submit} noValidate className="space-y-4">
          <VisualPreview src={draft.url} ratio={slot?.ratio ?? "16:9"} className="rounded-xl" />
          <p className="text-[13.5px] text-ink-700">
            Brouillon de <strong className="text-navy-900">{slot?.label ?? draft.slot}</strong>. Confirmez avec votre
            code PIN d'administrateur.
          </p>
          <PinInput
            label="Code de suppression (votre code PIN)"
            name="pin"
            value={pin}
            maxLength={4}
            disabled={locked || sending}
            error={error && !locked ? error : undefined}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, ""));
              setError(null);
            }}
            data-autofocus
          />
          {locked && <Notice tone="error">{SITE_VISUAL_MSG.pinLocked}</Notice>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={close}>
              Annuler
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={sending}
              disabled={locked}
              icon={<Trash2 className="h-4 w-4" />}
            >
              Supprimer définitivement
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
};
