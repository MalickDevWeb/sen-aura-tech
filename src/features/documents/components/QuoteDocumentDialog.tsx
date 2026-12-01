/**
 * Devis officiel : document affiché à l'écran (format A4, toujours clair) ET son PDF, qui en est la copie exacte
 * (services/documents/domToPdf). Ouvert depuis n'importe quel écran par `openQuoteDocument(données)`.
 * Informations du vendeur et logo : réglages de l'administration (rien d'inventé : vide = non affiché).
 */
import React, { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button, Dialog, FitToWidth, Notice } from "@/shared/ui";
import { documentLogoUrl, useSystemConfig } from "@/config/system-config";
import { formatCurrency } from "@/config/constants";
import { poleLabel } from "@/shared/utils/format";
import { numberToFrenchWords } from "@/services/documents/numberToFrenchWords";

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

const fcfa = (n: number) => formatCurrency(n, "FCFA");
const longDate = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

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

export const QuoteDocumentDialog: React.FC<{ quote: QuoteDocumentData | null; onClose: () => void }> = ({ quote, onClose }) => {
  const config = useSystemConfig();
  const docRef = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!quote) return null;

  const ref = quote.reference || quote.id;
  const issued = quote.createdAt ? new Date(quote.createdAt) : new Date();
  const validUntil = quote.validUntil ? new Date(quote.validUntil) : new Date(issued.getTime() + (quote.validityDays ?? 30) * 86_400_000);
  const lines = quote.items?.length
    ? quote.items.map((it) => ({ description: it.description, total: Number(it.totalFCFA) || 0 }))
    : [{ description: quote.serviceTitle, total: quote.budgetFCFA }];
  const total = quote.items?.length ? lines.reduce((s, l) => s + l.total, 0) : quote.budgetFCFA;
  const legal = config.legal;
  const company = [legal?.companyName || config.branding?.name || "SEN AURA TECH", legal?.legalForm].filter(Boolean).join(" ");
  const address = legal?.headOffice || config.contacts?.address;
  const phone = config.contacts?.whatsapp || config.contacts?.phone;

  const download = async () => {
    if (!docRef.current) return;
    setBusy(true);
    setError("");
    try {
      const { exportElementToPdf } = await import("@/services/documents/domToPdf");
      await exportElementToPdf(docRef.current, { fileName: `Devis_SEN_AURA_TECH_${ref}.pdf`, title: `Devis ${ref}`, orientation: "portrait" });
    } catch {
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
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}
      <div className="rounded-2xl border border-ink-100 bg-ink-50 p-2 sm:p-4">
        <FitToWidth width={794}>
          <article ref={docRef} data-theme="light" className="w-[794px] bg-white p-10 text-navy-900 shadow-card">
            {/* En-tête */}
            <header className="flex items-start justify-between gap-6">
              <div className="flex items-start gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- logo configurable (Cloudinary) capturé dans le PDF */}
                <img src={documentLogoUrl(config)} alt={company} crossOrigin="anonymous" className="h-16 w-auto max-w-[140px] object-contain" />
                <div className="pt-1 text-[12px] leading-relaxed text-ink-600">
                  <p className="text-[13px] font-bold text-navy-900">{company}</p>
                  {address && <p>{address}</p>}
                  <p>{[phone && `Tél. ${phone}`, config.contacts?.email, "www.senauratech.com"].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
              <div className="text-right">
                <h2 className="font-display text-[26px] font-extrabold uppercase tracking-wide text-navy-900">Devis</h2>
                <p className="text-[12.5px] font-semibold">N° {ref}</p>
                <p className="text-[12px] text-ink-600">Émis le {longDate(issued)}</p>
                <p className="mt-1 text-[12px] font-semibold text-gold-700">Valable jusqu'au {longDate(validUntil)}</p>
                {quote.status && STATUS_LABELS[quote.status] && (
                  <p className="mt-2 inline-block rounded-full bg-navy-50 px-2.5 py-0.5 text-[11px] font-bold text-navy-900">{STATUS_LABELS[quote.status]}</p>
                )}
              </div>
            </header>

            <div className="my-6 h-1 rounded-full bg-gold-500" />

            {/* Émetteur / client */}
            <section className="grid grid-cols-2 overflow-hidden rounded-xl border border-ink-200 text-[12.5px]">
              <div className="p-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-eyebrow text-ink-500">Émetteur</p>
                <p className="text-[14px] font-bold">{company}</p>
                {phone && <p>Tél. {phone}</p>}
                {config.contacts?.email && <p className="text-ink-600">{config.contacts.email}</p>}
              </div>
              <div className="border-l border-ink-200 p-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-eyebrow text-ink-500">Client</p>
                <p className="text-[14px] font-bold">{quote.userName || "Client"}</p>
                {quote.region && <p>{quote.region}</p>}
                {quote.userPhone && <p>Tél. {quote.userPhone}</p>}
                {quote.userEmail && <p className="text-ink-600">{quote.userEmail}</p>}
              </div>
            </section>

            {/* Objet */}
            <section className="mt-6 text-[12.5px]">
              <h3 className="text-[14px] font-bold">Objet</h3>
              <p className="mt-1 font-semibold text-navy-900">
                {quote.serviceTitle}
                {quote.pole ? <span className="font-normal text-ink-600"> — {poleLabel(quote.pole)}</span> : null}
              </p>
              {quote.description && <p className="mt-1 whitespace-pre-line leading-relaxed text-ink-700">{quote.description}</p>}
            </section>

            {/* Prestations */}
            <section className="mt-6">
              <table className="w-full text-left text-[12.5px]">
                <thead>
                  <tr className="bg-navy-900 text-[11px] uppercase tracking-wide text-on-strong">
                    <th className="px-4 py-2.5 font-bold">Désignation</th>
                    <th className="w-40 px-4 py-2.5 text-right font-bold">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100 border-x border-b border-ink-200">
                  {lines.map((l, i) => (
                    <tr key={i}>
                      <td className="px-4 py-2.5">{l.description}</td>
                      <td className="px-4 py-2.5 text-right font-bold tabular-nums">{fcfa(l.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Total */}
            <section className="ml-auto mt-6 max-w-sm overflow-hidden rounded-xl border border-ink-200 text-[12.5px]">
              <div className="flex justify-between bg-navy-900 px-4 py-3 text-[14px] font-extrabold text-on-strong">
                <span>Montant total</span>
                <span className="tabular-nums text-gold-400">{fcfa(total)}</span>
              </div>
            </section>
            <p className="mt-3 text-right text-[12px] text-ink-600">
              Arrêté à la somme de : <span className="italic text-ink-700">{numberToFrenchWords(total)}</span>
            </p>

            {/* Conditions */}
            <section className="mt-8 rounded-xl bg-ink-50 p-4 text-[12px] leading-relaxed text-ink-700">
              <p className="font-bold text-navy-900">Conditions</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                <li>Proposition valable jusqu'au {longDate(validUntil)}.</li>
                <li>Le devis n'engage les deux parties qu'après son acceptation depuis votre espace client.</li>
                <li>Paiement par Wave ou Orange Money ; facture remise après paiement.</li>
              </ul>
            </section>

            {/* Pied */}
            <footer className="mt-8 border-t border-ink-200 pt-3 text-center text-[11px] text-ink-500">
              {[company, legal?.ninea && `NINEA : ${legal.ninea}`, legal?.rccm && `RCCM : ${legal.rccm}`].filter(Boolean).join(" · ")}
            </footer>
          </article>
        </FitToWidth>
      </div>
    </Dialog>
  );
};
