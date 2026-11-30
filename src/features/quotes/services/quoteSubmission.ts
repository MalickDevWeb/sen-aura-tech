/**
 * Envoi d'une demande de devis (formulaire connecté, ou brouillon d'un visiteur finalisé après connexion).
 * Le devis n'est ajouté à la session QUE si le serveur (réel ou simulé) l'a enregistré : jamais de faux succès.
 * Le matricule d'un ambassadeur mémorisé (lien / QR de parrainage) est joint pour l'attribution.
 */
import { quotesApi } from "@/services/api/endpoints/quotes";
import { readAmbassadorReferrer } from "@/services/api/endpoints/ambassadors";
import type { QuoteDTO, QuoteSubmitInput } from "@/services/api/contract/domains/quotes";
import { store } from "@/shared/state/store";
import { eventBus, EVENTS } from "@/shared/state/event-bus";

/** Résultat d'un envoi : `quote` présent si et seulement si `ok`. */
export interface QuoteSubmitOutcome {
  ok: boolean;
  quote?: QuoteDTO;
  duplicate?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  status?: number;
}

/** Ajoute / remplace le devis renvoyé par le serveur dans la session et prévient les écrans abonnés. */
export function upsertSessionQuote(quote: QuoteDTO): void {
  store.quotes = [quote, ...store.quotes.filter((q) => q.id !== quote.id)];
  eventBus.publish(EVENTS.QUOTE_CREATED, quote);
}

export async function sendQuoteRequest(input: Omit<QuoteSubmitInput, "referrerCode">): Promise<QuoteSubmitOutcome> {
  const referrerCode = readAmbassadorReferrer()?.code || undefined;
  const res = await quotesApi.submit({ ...input, referrerCode });
  if (!res.ok || !res.data?.quote) {
    const fieldErrors = (res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors;
    return {
      ok: false,
      status: res.status,
      fieldErrors,
      error:
        res.status === 0
          ? "Le serveur ne répond pas. Votre saisie est conservée : réessayez dans un instant."
          : res.error || "La demande n'a pas pu être enregistrée. Réessayez.",
    };
  }
  upsertSessionQuote(res.data.quote);
  store.clearQuoteDraft();
  return { ok: true, quote: res.data.quote, duplicate: Boolean(res.data.duplicate) };
}

/**
 * Brouillon d'un visiteur → vraie demande, juste après la connexion / l'inscription.
 * À appeler par l'application après une authentification réussie (App.handleAuthSuccess).
 * Renvoie null s'il n'y a pas de brouillon. En cas d'échec, le brouillon est conservé (le formulaire le reprend).
 */
export async function finalizeQuoteDraft(): Promise<QuoteSubmitOutcome | null> {
  const draft = store.getQuoteDraft();
  if (!draft || !draft.serviceTitle) return null;
  const user = store.currentUser;
  return sendQuoteRequest({
    pole: draft.pole || "SOLUTIONS_NUMERIQUES",
    serviceTitle: draft.serviceTitle,
    projectType: (draft as { projectType?: string }).projectType,
    description: draft.description || "",
    options: draft.options || [],
    budgetFCFA: draft.budgetFCFA,
    timeframe: draft.timeframe,
    region: draft.region || user.region || "Dakar",
    userName: draft.userName || user.fullName,
    userPhone: draft.userPhone || user.phone,
    userEmail: draft.userEmail || user.email || undefined,
  });
}
