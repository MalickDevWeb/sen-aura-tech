import React, { useState } from "react";
import { CheckCircle2, Download, Eye, FileText, MessageCircle, Plus, Sparkles, Trash2, XCircle } from "lucide-react";
import { store } from "@/shared/state/store";
import { formatCurrency } from "@/config/constants";
import { openQuoteDocument } from "@/features/documents";
import { QuoteRequestDTO } from "@/services/api/contracts";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { quoteSubmitSchema } from "@/services/api/contract/domains/quotes";
import { Badge, Button, Card, CardHeader, Dialog, DataTable, type DataTableColumn, useNotice } from "@/shared/ui";
import { AdminQuoteProposalModal } from "../AdminQuoteProposalModal";
import { AdminFormDialog, type AdminField } from "../AdminFormDialog";
import { useAdminConfirm } from "../../hooks/useAdminFeedback";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { type AdminDashboardProps } from "../../types";
import { POLE_LABELS, formatDate } from "@/shared/utils/format";

/** Noms de champs = ceux de `quoteSubmitSchema` (validation identique au serveur). */
const NEW_QUOTE_FIELDS: AdminField[] = [
  {
    name: "serviceTitle",
    label: "Intitulé du projet",
    required: true,
    placeholder: "Ex. Audit de l'infrastructure réseau",
  },
  {
    name: "pole",
    label: "Pôle",
    type: "select",
    options: Object.entries(POLE_LABELS).map(([value, label]) => ({ value, label })),
  },
  { name: "userName", label: "Nom du client (contact)", required: true, placeholder: "Ex. Awa Ndiaye" },
  { name: "userPhone", label: "Téléphone du client", type: "tel", required: true },
  { name: "userEmail", label: "E-mail du client", type: "email", hint: "Facultatif" },
  { name: "budgetFCFA", label: "Budget estimé (FCFA)", type: "number", min: 0 },
  { name: "region", label: "Région", required: true, placeholder: "Ex. Dakar" },
  {
    name: "description",
    label: "Description du besoin",
    type: "textarea",
    required: true,
    hint: "10 caractères minimum",
  },
];

const isPending = (q: QuoteRequestDTO) => q.status === "EN_ATTENTE" || q.status === "EN_ETUDE";
const isValidated = (q: QuoteRequestDTO) => q.status === "VALIDE" || (q.status as string) === "Validé";

const waLink = (q: QuoteRequestDTO) =>
  `https://wa.me/${String(q.userPhone || "").replace(/\D/g, "")}?text=${encodeURIComponent(
    `Bonjour ${q.userName}, SEN AURA TECH vous contacte à propos de votre devis ${q.id} (${q.serviceTitle}).`,
  )}`;

const downloadPdf = (q: QuoteRequestDTO) =>
  openQuoteDocument({
    id: q.id,
    reference: q.id,
    pole: q.pole,
    serviceTitle: q.serviceTitle,
    description: q.description,
    region: q.region || "",
    budgetFCFA: q.proposalAmountFCFA || q.budgetFCFA || 0,
    userName: q.userName,
    userPhone: q.userPhone,
    userEmail: q.userEmail,
    status: q.status,
    createdAt: q.publishedAt || q.createdAt,
    validUntil: q.validUntil,
    items: q.items?.map((it) => ({ description: it.description, totalFCFA: it.totalFCFA })),
  });

export const AdminQuotesTab: React.FC<AdminDashboardProps> = ({
  adminQuotes,
  setAdminQuotes,
  adminQuoteFilter,
  setAdminQuoteFilter,
  selectedQuoteForProposal,
  setSelectedQuoteForProposal,
  adminPros,
  currency,
}) => {
  const { confirm, confirmDialog } = useAdminConfirm();
  const { notify, noticeEl } = useNotice();
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<QuoteRequestDTO | null>(null);

  // Doublons d'identifiant possibles entre store et API : on n'affiche chaque devis qu'une fois.
  const quotes = adminQuotes.filter((q, i, all) => all.findIndex((x) => x.id === q.id) === i);

  const recordDecision = (q: QuoteRequestDTO, decision: "ACCEPTE" | "REFUSE") =>
    confirm({
      title: decision === "ACCEPTE" ? "Enregistrer l'acceptation ?" : "Enregistrer le refus ?",
      message: `Décision du client ${q.userName} pour le devis ${q.id}.`,
      confirmLabel: decision === "ACCEPTE" ? "Marquer accepté" : "Marquer refusé",
      onConfirm: async () => {
        const res = await store.recordClientQuoteDecision(q.id, decision);
        if (!res.ok) return notify("error", `Devis ${q.id} : ${res.error}`);
        const saved = store.quotes.find((item) => item.id === q.id);
        const status = decision === "ACCEPTE" ? "VALIDE" : "REFUSE";
        setAdminQuotes(
          adminQuotes.map((item) =>
            item.id === q.id
              ? (saved ?? { ...item, status, clientDecision: decision === "ACCEPTE" ? "ACCEPTED" : "REJECTED" })
              : item,
          ),
        );
        notify("success", `Devis ${q.id} marqué ${decision === "ACCEPTE" ? "accepté" : "refusé"}.`);
      },
    });

  const createQuote = async (_v: Record<string, string>, data: any) => {
    const res = await quotesApi.submit(data);
    if (!res.ok || !res.data?.quote)
      return { error: `Devis non créé : ${res.error}`, fieldErrors: (res.data as any)?.fieldErrors };
    const saved = res.data.quote as unknown as QuoteRequestDTO;
    setAdminQuotes([saved, ...adminQuotes.filter((q) => q.id !== saved.id)]);
    notify("success", `Devis ${saved.id} créé.`);
  };

  const columns: DataTableColumn<QuoteRequestDTO>[] = [
    {
      key: "quote",
      header: "Devis",
      primary: true,
      render: (q) => (
        <span className="block min-w-0 max-w-[15rem] 2xl:max-w-[22rem]">
          <span className="block truncate font-semibold text-navy-900" title={q.serviceTitle}>
            {q.serviceTitle}
          </span>
          <span className="block text-[12.5px] text-ink-600">
            {q.id} · {POLE_LABELS[q.pole] ?? q.pole}
          </span>
        </span>
      ),
    },
    {
      key: "client",
      header: "Client",
      render: (q) => (
        <span className="block">
          <span className="block font-semibold">{q.userName}</span>
          <span className="block whitespace-nowrap text-[12.5px] text-ink-600">{q.userPhone}</span>
        </span>
      ),
    },
    {
      key: "amount",
      header: "Montant",
      className: "whitespace-nowrap",
      render: (q) =>
        q.proposalAmountFCFA ? (
          <span className="block">
            <span className="block font-semibold">{formatCurrency(q.proposalAmountFCFA, currency)}</span>
            <span className="block text-[12px] text-ink-600">Proposition</span>
          </span>
        ) : q.budgetFCFA ? (
          <span className="block">
            <span className="block">{formatCurrency(q.budgetFCFA, currency)}</span>
            <span className="block text-[12px] text-ink-600">Budget client</span>
          </span>
        ) : (
          <span className="text-ink-500">—</span>
        ),
    },
    {
      key: "status",
      header: "Statut",
      aside: true,
      render: (q) => (
        <span className="flex flex-col items-start gap-1">
          <BusinessStatus status={q.status} />
          {q.createdAt && (
            <span className="whitespace-nowrap text-[12px] text-ink-600">Reçu le {formatDate(q.createdAt)}</span>
          )}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {noticeEl}
      <Card padding="lg">
        <CardHeader title={`Devis & projets (${quotes.length})`} />
        <p className="-mt-2 mb-4 text-[13.5px] text-ink-600">
          Étudiez les demandes, chiffrez et publiez la proposition : le client peut alors télécharger son devis PDF.
        </p>
        <DataTable
          pageSize={10}
          label="Demandes de devis"
          rows={quotes}
          rowKey={(q) => q.id}
          columns={columns}
          searchText={(q) => `${q.id} ${q.serviceTitle} ${q.userName} ${q.userPhone} ${q.userEmail ?? ""}`}
          searchPlaceholder="Référence, projet ou client…"
          filter={adminQuoteFilter}
          onFilterChange={setAdminQuoteFilter}
          filters={[
            { id: "ALL", label: "Tous" },
            { id: "EN_ATTENTE", label: "À chiffrer", match: isPending },
            {
              id: "PROPOSITION_ENVOYEE",
              label: "Proposition envoyée",
              match: (q) => q.status === "PROPOSITION_ENVOYEE",
            },
            { id: "VALIDE", label: "Acceptés", match: isValidated },
            { id: "REFUSE", label: "Refusés", match: (q) => q.status === "REFUSE" },
          ]}
          toolbar={
            <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>
              Nouveau devis
            </Button>
          }
          actions={[
            {
              label: (q) => (isPending(q) ? "Chiffrer" : "Modifier"),
              icon: <Sparkles className="h-4 w-4" />,
              tone: "primary",
              onClick: (q) => setSelectedQuoteForProposal(q),
            },
            { label: "Détail", icon: <Eye className="h-4 w-4" />, onClick: (q) => setDetail(q) },
            {
              label: "WhatsApp",
              icon: <MessageCircle className="h-4 w-4" />,
              href: waLink,
              hidden: (q) => !q.userPhone,
              onClick: () => {},
            },
            {
              label: "Supprimer",
              icon: <Trash2 className="h-4 w-4" />,
              tone: "danger",
              onClick: (q) =>
                confirm({
                  title: "Supprimer ce devis ?",
                  message: `La demande ${q.id} (${q.serviceTitle}) sera définitivement supprimée.`,
                  danger: true,
                  onConfirm: async () => {
                    const res = await store.deleteQuote(q.id);
                    if (!res.ok) return notify("error", `Suppression impossible : ${res.error}`);
                    setAdminQuotes(adminQuotes.filter((item) => item.id !== q.id));
                    notify("success", `Devis ${q.id} supprimé.`);
                  },
                }),
            },
          ]}
          empty={{
            icon: <FileText className="h-5 w-5" />,
            title: "Aucun devis",
            text: "Les demandes de devis soumises par les clients apparaîtront ici.",
          }}
        />
      </Card>

      <Dialog
        open={!!detail}
        onClose={() => setDetail(null)}
        size="lg"
        title={detail?.serviceTitle}
        description={
          detail
            ? `${detail.id} · ${POLE_LABELS[detail.pole] ?? detail.pole} · reçu le ${formatDate(detail.createdAt)}`
            : undefined
        }
        footer={
          detail && (
            <>
              <Button
                variant="ghost"
                icon={<Download className="h-4 w-4" />}
                onClick={() => downloadPdf(detail)}
                className="sm:mr-auto"
              >
                PDF
              </Button>
              {detail.status === "PROPOSITION_ENVOYEE" && (
                <>
                  <Button
                    variant="outline"
                    icon={<XCircle className="h-4 w-4" />}
                    onClick={() => {
                      setDetail(null);
                      recordDecision(detail, "REFUSE");
                    }}
                  >
                    Marquer refusé
                  </Button>
                  <Button
                    variant="outline"
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    onClick={() => {
                      setDetail(null);
                      recordDecision(detail, "ACCEPTE");
                    }}
                  >
                    Marquer accepté
                  </Button>
                </>
              )}
              <Button
                variant="secondary"
                icon={<Sparkles className="h-4 w-4" />}
                onClick={() => {
                  setSelectedQuoteForProposal(detail);
                  setDetail(null);
                }}
              >
                {isPending(detail) ? "Établir la proposition" : "Modifier la proposition"}
              </Button>
            </>
          )
        }
      >
        {detail && (
          <div className="space-y-4 text-[14px]">
            <div className="flex flex-wrap items-center gap-2">
              <BusinessStatus status={detail.status} />
              {detail.timeframe && <Badge>Délai : {detail.timeframe}</Badge>}
            </div>
            <dl className="grid grid-cols-1 gap-3 rounded-2xl bg-ink-50 p-4 sm:grid-cols-2">
              <div>
                <dt className="text-[12px] text-ink-600">Client</dt>
                <dd className="font-semibold text-navy-900">{detail.userName}</dd>
                <dd className="text-ink-700">{[detail.userPhone, detail.userEmail].filter(Boolean).join(" · ")}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-600">Région</dt>
                <dd className="font-semibold text-navy-900">{detail.region || "—"}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-600">Budget client</dt>
                <dd className="font-semibold text-navy-900">
                  {detail.budgetFCFA ? formatCurrency(detail.budgetFCFA, currency) : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-600">Proposition</dt>
                <dd className="font-semibold text-navy-900">
                  {detail.proposalAmountFCFA
                    ? formatCurrency(detail.proposalAmountFCFA, currency)
                    : "Pas encore chiffrée"}
                </dd>
              </div>
              {detail.assignedExpertName && (
                <div className="sm:col-span-2">
                  <dt className="text-[12px] text-ink-600">Expert assigné</dt>
                  <dd className="font-semibold text-navy-900">
                    {detail.assignedExpertName}
                    {detail.assignedExpertPhone ? ` · ${detail.assignedExpertPhone}` : ""}
                  </dd>
                </div>
              )}
            </dl>
            {detail.description && (
              <p className="whitespace-pre-line leading-relaxed text-ink-700">{detail.description}</p>
            )}
            {!!detail.options?.length && (
              <div className="flex flex-wrap gap-1.5">
                {detail.options.map((o, i) => (
                  <Badge key={i} tone="info">
                    {o}
                  </Badge>
                ))}
              </div>
            )}
            {detail.clientNotes && (
              <p className="rounded-2xl border border-ink-100 p-3 text-ink-700">
                <span className="font-semibold text-navy-900">Note du client : </span>
                {detail.clientNotes}
              </p>
            )}
          </div>
        )}
      </Dialog>

      <AdminFormDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Nouveau devis"
        fields={NEW_QUOTE_FIELDS}
        schema={quoteSubmitSchema}
        submitLabel="Créer le devis"
        onSubmit={createQuote}
      />

      <AdminQuoteProposalModal
        isOpen={!!selectedQuoteForProposal}
        quote={selectedQuoteForProposal}
        onClose={() => setSelectedQuoteForProposal(null)}
        adminPros={adminPros}
        currency={currency}
        onPublish={(updated) => {
          setAdminQuotes(adminQuotes.map((item) => (item.id === updated.id ? updated : item)));
          notify("success", `Proposition du devis ${updated.id} publiée : le client peut télécharger son devis PDF.`);
        }}
      />

      {confirmDialog}
    </div>
  );
};
