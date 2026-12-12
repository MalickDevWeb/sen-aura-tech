/**
 * Devis officiel : document affiché à l'écran (format A4, toujours clair) ET son PDF, qui en est la copie exacte
 * (services/documents/domToPdf). Ouvert depuis n'importe quel écran par `openQuoteDocument(données)`.
 * Mise en page : modèle officiel commun aux factures (./OfficialDocument). Prestataire et logo : réglages de l'administration.
 */
import React, { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button, Dialog, FitToWidth, Notice } from "@/shared/ui";
import { poleLabel } from "@/shared/utils/format";
import {
  A4_WIDTH,
  DocClosing,
  DocConditions,
  DocFooter,
  DocHeader,
  DocNote,
  DocObjet,
  DocParties,
  DocSection,
  DocSheet,
  DocSummary,
  DocTable,
  DocTotal,
  docDate,
  docFcfa,
  docNumber,
  useDocumentCompany,
} from "./OfficialDocument";
import { reloadIfStaleChunk } from "@/shared/components/staleChunk";

export interface QuoteDocumentData {
  id: string;
  reference?: string;
  pole?: string;
  serviceTitle: string;
  description?: string;
  region?: string;
  /** Montant proposé (ou budget indicatif si la proposition n'est pas encore chiffrée) */
  budgetFCFA: number;
  userName?: string;
  userPhone?: string;
  userEmail?: string;
  status?: string;
  createdAt?: string;
  /** Date limite de la proposition (sinon : date + validityDays) */
  validUntil?: string;
  validityDays?: number;
  items?: { description: string; totalFCFA: number | string }[];
}

const OPEN_EVENT = "sat:open-quote-document";

/** Ouvre le devis (aperçu + téléchargement PDF). */
export function openQuoteDocument(data: QuoteDocumentData): void {
  window.dispatchEvent(new CustomEvent<QuoteDocumentData>(OPEN_EVENT, { detail: data }));
}

const STATUS_LABELS: Record<string, string> = {
  EN_ATTENTE: "Demande reçue",
  EN_ETUDE: "En étude",
  PROPOSITION_ENVOYEE: "Proposition envoyée",
  VALIDE: "Accepté",
  REFUSE: "Refusé",
};

/** Hôte unique (monté une fois dans App) : écoute openQuoteDocument et affiche la fenêtre. */
export const QuoteDocumentHost: React.FC = () => {
  const [quote, setQuote] = useState<QuoteDocumentData | null>(null);
  useEffect(() => {
    const onOpen = (e: Event) => setQuote((e as CustomEvent<QuoteDocumentData>).detail);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);
  return <QuoteDocumentDialog quote={quote} onClose={() => setQuote(null)} />;
};

export const QuoteDocumentDialog: React.FC<{ quote: QuoteDocumentData | null; onClose: () => void }> = ({
  quote,
  onClose,
}) => {
  const company = useDocumentCompany();
  const docRef = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!quote) return null;

  const ref = quote.reference || quote.id;
  const issued = quote.createdAt ? new Date(quote.createdAt) : new Date();
  const validUntil = quote.validUntil
    ? new Date(quote.validUntil)
    : new Date(issued.getTime() + (quote.validityDays ?? 30) * 86_400_000);
  const lines = quote.items?.length
    ? quote.items.map((it) => ({ description: it.description, total: Number(it.totalFCFA) || 0 }))
    : [{ description: quote.serviceTitle, total: quote.budgetFCFA }];
  const total = quote.items?.length ? lines.reduce((s, l) => s + l.total, 0) : quote.budgetFCFA;
  const status = quote.status && STATUS_LABELS[quote.status];
  const proposed = quote.status === "PROPOSITION_ENVOYEE" || quote.status === "VALIDE" || !!quote.items?.length;

  const download = async () => {
    if (!docRef.current) return;
    setBusy(true);
    setError("");
    try {
      const { exportElementToPdf } = await import("@/services/documents/domToPdf");
      await exportElementToPdf(docRef.current, {
        fileName: `Devis_SEN_AURA_TECH_${ref}.pdf`,
        title: `Devis ${ref}`,
        orientation: "portrait",
      });
    } catch (err) {
      if (reloadIfStaleChunk(err)) return; // onglet d'une ancienne version : la page se recharge
      setError("Le PDF n'a pas pu être généré. Réessayez dans un instant.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="xl"
      theme="light"
      title="Devis"
      description={`Réf. ${ref}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
          <Button variant="secondary" icon={<Download className="h-4 w-4" />} loading={busy} onClick={download}>
            Télécharger le PDF
          </Button>
        </>
      }
    >
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}
      <div className="rounded-2xl border border-ink-100 bg-ink-50 p-2 sm:p-4">
        <FitToWidth width={A4_WIDTH}>
          <DocSheet ref={docRef} footer={<DocFooter left={company.footerLeft} right={company.footerRight} />}>
            <DocHeader
              kind="Devis"
              number={ref}
              date={docDate(issued)}
              subtitle={quote.pole ? poleLabel(quote.pole) : undefined}
              extra={status ? <span className="text-[12px] font-semibold text-gold-700">{status}</span> : undefined}
            />

            <DocParties
              seller={{
                label: "Prestataire",
                lines: [
                  company.name,
                  company.phone && `Tél. : ${company.phone}`,
                  company.address,
                  company.email,
                  company.website,
                ],
              }}
              client={{
                label: "Client",
                lines: [
                  quote.userName || "Client",
                  quote.region,
                  quote.userPhone && `Tél. : ${quote.userPhone}`,
                  quote.userEmail,
                ],
              }}
            />

            <DocObjet>
              <span className="font-semibold">{quote.serviceTitle}</span>
              {quote.description && (
                <span className="mt-0.5 block whitespace-pre-line text-ink-700">{quote.description}</span>
              )}
            </DocObjet>

            <DocSection n={1} title={proposed ? "Prestations proposées" : "Prestation demandée"}>
              <DocTable
                columns={[{ header: "Prestation" }, { header: "Montant (FCFA)", align: "right", width: 170 }]}
                rows={lines.map((l) => [l.description, docNumber(l.total)])}
              />
              {!proposed && (
                <DocNote>
                  Montant indicatif (budget communiqué) : la proposition chiffrée vous sera envoyée après étude.
                </DocNote>
              )}
            </DocSection>

            <DocSummary rows={[["Validité de la proposition", `jusqu'au ${docDate(validUntil)}`]]} />
            <DocTotal label={proposed ? "Total du devis" : "Budget indicatif"} value={docFcfa(total)} />

            <DocConditions
              n={2}
              items={[
                `Proposition valable jusqu'au ${docDate(validUntil)}.`,
                "Le devis n'engage les deux parties qu'après son acceptation depuis votre espace client.",
                "Paiement par Wave ou Orange Money ; la facture est remise après paiement.",
                "Toute fonctionnalité hors périmètre initial fera l'objet d'un accord ou d'un devis complémentaire.",
              ]}
            />

            <DocClosing amount={total} verb="Arrêté" company={company.name} phone={company.phone} />
          </DocSheet>
        </FitToWidth>
      </div>
    </Dialog>
  );
};
