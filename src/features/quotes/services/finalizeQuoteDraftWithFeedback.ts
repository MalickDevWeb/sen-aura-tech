/**
 * Brouillon de devis d'un visiteur, envoyé juste après la connexion : le résultat est TOUJOURS dit à l'utilisateur.
 * - envoyé : référence affichée ;
 * - champ refusé par le serveur (400 / 422) : proposer de corriger la demande (le formulaire reprend le brouillon) ;
 * - réseau ou serveur en panne : proposer de renvoyer, autant de fois que voulu (le brouillon est conservé).
 */
import { alertInfo, confirmAction } from "@/shared/shell";
import { finalizeQuoteDraft } from "./quoteSubmission";

const isInputError = (status?: number) => status === 400 || status === 422;

export async function finalizeQuoteDraftWithFeedback(onEdit: () => void): Promise<void> {
  for (;;) {
    const outcome = await finalizeQuoteDraft();
    if (!outcome) return;
    if (outcome.ok) {
      const reference = outcome.quote?.id;
      await alertInfo({
        type: "success",
        title: outcome.duplicate ? "Demande déjà reçue" : "Demande de devis envoyée",
        message: `${reference ? `Référence ${reference}. ` : ""}Suivez-la dans « Mes devis ».`,
      });
      return;
    }
    const message = `${outcome.error || "La demande n'a pas pu être enregistrée."} Votre saisie est conservée.`;
    if (isInputError(outcome.status)) {
      const edit = await confirmAction({
        type: "warning",
        title: "Demande de devis à corriger",
        message,
        confirmText: "Corriger ma demande",
        cancelText: "Plus tard",
      });
      if (edit) onEdit();
      return;
    }
    const retry = await confirmAction({
      type: "warning",
      title: "Demande de devis non envoyée",
      message,
      confirmText: "Renvoyer",
      cancelText: "Plus tard",
    });
    if (!retry) return;
  }
}
