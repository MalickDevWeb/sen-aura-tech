import React, { useEffect, useState } from "react";
import { FileText, Plus } from "lucide-react";
import { deriveCommercialOutcome, formatCommercialReferrals } from "@/domains/intelligence";
import type { IntelligenceProspectDTO } from "@/services/api/contract/domains/intelligence";
import { quoteSubmitSchema, type QuoteSubmitInput } from "@/services/api/contract/domains/quotes";
import type { QuoteRequestDTO } from "@/services/api/contracts";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { useRights } from "@/shared/shell";
import { Badge, Button, Card, CardHeader, Notice } from "@/shared/ui";
import { POLE_LABELS } from "@/shared/utils/format";
import { AdminFormDialog, type AdminFormValues } from "../../AdminFormDialog";
import { NEW_QUOTE_FIELDS } from "../AdminQuotesTab/helpers";

interface Props {
  prospect: IntelligenceProspectDTO;
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export const ProspectQuotePanel: React.FC<Props> = ({ prospect }) => {
  const { createQuote, readQuotes } = useRights({
    createQuote: "superAdmin",
    readQuotes: ["devis.devis", "lire"],
  });
  const [quotes, setQuotes] = useState<QuoteRequestDTO[]>([]);
  const [loading, setLoading] = useState(readQuotes);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const commercialOutcome = deriveCommercialOutcome(quotes);

  useEffect(() => {
    if (!readQuotes) {
      setLoading(false);
      setQuotes([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    void quotesApi
      .listAll()
      .then((result) => {
        if (!active) return;
        if (!result.ok || !result.data) {
          setError(result.error ?? "Les devis liés n'ont pas pu être chargés.");
          return;
        }
        setQuotes(result.data.quotes.filter((quote) => quote.prospectId === prospect.id));
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Les devis liés n'ont pas pu être chargés.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [prospect.id, readQuotes]);

  const submitQuote = async (_values: AdminFormValues, data: QuoteSubmitInput) => {
    const result = await quotesApi.submit({ ...data, prospectId: prospect.id });
    if (!result.ok || !result.data?.quote) {
      return { error: `Devis non créé : ${result.error}` };
    }
    const quote: QuoteRequestDTO = result.data.quote;
    setQuotes((current) => [quote, ...current.filter((item) => item.id !== quote.id)]);
    setSuccess(`L'offre « ${quote.serviceTitle} » est rattachée à ce prospect via le devis ${quote.id}.`);
  };

  return (
    <Card padding="lg">
      <CardHeader
        title={`Offres liées (${quotes.length})`}
        action={
          createQuote && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>
              Créer un devis
            </Button>
          )
        }
      />
      {success && (
        <Notice tone="success" className="mb-4">
          {success}
        </Notice>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-100 bg-ink-50 px-3 py-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Résultat commercial</p>
          <p className="mt-0.5 font-semibold text-navy-900">{commercialOutcome.label}</p>
        </div>
        {commercialOutcome.quoteId && (
          <Badge
            tone={
              commercialOutcome.outcome === "PERDU"
                ? "danger"
                : commercialOutcome.outcome === "VENTE_CONFIRME"
                  ? "success"
                  : "warning"
            }
          >
            Devis {commercialOutcome.quoteId}
          </Badge>
        )}
      </div>
      {error && (
        <Notice tone="error" className="mb-4">
          Impossible de charger les devis : {error}
        </Notice>
      )}
      {loading ? (
        <p className="text-sm text-ink-600">Chargement des devis liés…</p>
      ) : quotes.length ? (
        <ul className="space-y-3">
          {quotes.map((quote) => (
            <li
              key={quote.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-100 p-3"
            >
              <div className="flex items-start gap-3">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-ink-500" />
                <div>
                  <p className="font-semibold text-navy-900">{quote.serviceTitle}</p>
                  <p className="mt-1 text-xs text-ink-600">
                    {POLE_LABELS[quote.pole] ?? quote.pole} · {quote.id} · {formatDate(quote.createdAt)}
                  </p>
                  {formatCommercialReferrals(quote).length > 0 && (
                    <p className="mt-1 text-xs text-ink-600">{formatCommercialReferrals(quote).join(" · ")}</p>
                  )}
                </div>
              </div>
              <Badge tone="neutral">{quote.status}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-600">Aucune offre n'est encore rattachée à ce prospect.</p>
      )}
      {createQuote && (
        <AdminFormDialog
          open={creating}
          onClose={() => setCreating(false)}
          title="Créer un devis pour ce prospect"
          description="Renseignez le besoin et le nom du contact. Le téléphone du prospect est prérempli s'il est disponible."
          fields={NEW_QUOTE_FIELDS}
          initial={{ userPhone: prospect.phone ?? "" }}
          schema={quoteSubmitSchema}
          submitLabel="Créer et rattacher"
          onSubmit={submitQuote}
        />
      )}
    </Card>
  );
};
