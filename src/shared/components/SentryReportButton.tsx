"use client";

import * as Sentry from "@sentry/nextjs";
import { useState } from "react";

interface SentryReportButtonProps {
  eventId?: string;
  className?: string;
}

/** Bouton ouvrant le formulaire Sentry User Feedback en français, lié à l'erreur capturée. */
export function SentryReportButton({ eventId, className }: SentryReportButtonProps) {
  const [opening, setOpening] = useState(false);

  const handleOpenFeedback = async () => {
    setOpening(true);
    try {
      const feedback = Sentry.getFeedback();
      if (feedback) {
        const dialog = await feedback.createForm({
          tags: eventId ? { associated_event_id: eventId } : undefined,
          onFormClose: () => {
            dialog.removeFromDom();
          },
        });
        dialog.appendToDom();
        dialog.open();
        return;
      }

      if (eventId) {
        Sentry.showReportDialog({
          eventId,
          lang: "fr",
          title: "Signaler un problème",
          subtitle: "Notre équipe technique a été alertée.",
          subtitle2: "Décrivez ce que vous faisiez pour nous aider à corriger plus vite.",
          labelName: "Nom",
          labelEmail: "E-mail",
          labelComments: "Que s'est-il passé ?",
          labelClose: "Fermer",
          labelSubmit: "Envoyer",
          errorGeneric: "Une erreur est survenue lors de l'envoi. Veuillez réessayer.",
          errorFormEntry: "Certains champs sont invalides. Veuillez vérifier votre saisie.",
          successMessage: "Merci pour votre signalement !",
        });
      }
    } finally {
      setOpening(false);
    }
  };

  return (
    <button
      type="button"
      disabled={opening}
      onClick={handleOpenFeedback}
      className={
        className ??
        "rounded-xl border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-ink-50 disabled:opacity-60"
      }
    >
      {opening ? "Ouverture..." : "Signaler le problème"}
    </button>
  );
}
