/**
 * Projets d'un partenaire (admin) : liste (GET /api/partners/projects?partnerId=) et avancement
 * EN_COURS → LIVRE → PAYE (PUT /api/v1/partenaires/admin/projets/:id/statut). PAYE rend la commission acquise ;
 * « Annuler le projet » (EN_COURS ou LIVRE, après confirmation) abandonne la commission prévisionnelle ou en attente ;
 * un projet ANNULE (décision de l'admin, ou devis d'origine annulé) reste affiché, sans commission.
 */
import React, { useCallback, useEffect, useState } from "react";
import { useCan } from "@/shared/shell";
import { Ban, CheckCircle2, FolderKanban, Truck } from "lucide-react";
import {
  PARTNER_DELETED_LABEL,
  PARTNER_PROJECT_STATUS_LABELS,
  isAnonymizedPartner,
  nextPartnerProjectStatus,
  partnerProjectLifecycle,
} from "@/domains/partenaires";
import type { PartnerDTO, PartnerProjectDTO } from "@/services/api/contract/domains/quotes";
import { partnersApi } from "@/services/api/endpoints/partners";
import { Button, DataTable, Dialog, Notice, PriceDisplay, type DataTableColumn } from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { formatDate } from "@/shared/utils/format";
import { allowIf } from "../../../hooks/teamGate";

const columns: DataTableColumn<PartnerProjectDTO>[] = [
  {
    key: "project",
    header: "Projet",
    primary: true,
    render: (p) => (
      <span className="block">
        <span className="block font-semibold text-navy-900">{p.title}</span>
        <span className="block text-[12.5px] text-ink-600">
          {p.id} · {p.clientName}
        </span>
      </span>
    ),
  },
  { key: "amount", header: "Montant", render: (p) => <PriceDisplay amountFcfa={p.amountFCFA} /> },
  { key: "commission", header: "Commission", render: (p) => <PriceDisplay amountFcfa={p.commissionFCFA} /> },
  { key: "date", header: "Date", hideOnMobile: true, render: (p) => formatDate(p.createdAt) || "—" },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (p) => <BusinessStatus status={p.status} labels={PARTNER_PROJECT_STATUS_LABELS} />,
  },
];

const DONE = {
  LIVRE: "livré au client (commission en attente du paiement).",
  PAYE: "payé. La commission est acquise et entre dans le solde du partenaire.",
  ANNULE: "annulé. La commission n'est plus due.",
} as const;

interface Props {
  partner: PartnerDTO | null;
  onClose: () => void;
  onCreate: (partner: PartnerDTO) => void;
}

export const PartnerProjectsDialog: React.FC<Props> = ({ partner, onClose, onCreate }) => {
  const [projects, setProjects] = useState<PartnerProjectDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [cancelling, setCancelling] = useState<PartnerProjectDTO | null>(null);
  const partnerId = partner?.id;
  const canCreate = useCan("partenaires.projets", "creer");
  const canEdit = useCan("partenaires.projets", "modifier");

  const load = useCallback(async () => {
    if (!partnerId) return;
    setLoading(true);
    const res = await partnersApi.projects(partnerId);
    if (res.ok && res.data) setProjects(res.data.projects);
    else setMessage({ tone: "error", text: res.error || "Projets indisponibles." });
    setLoading(false);
  }, [partnerId]);

  useEffect(() => {
    setMessage(null);
    setCancelling(null);
    setProjects([]);
    void load();
  }, [load]);

  const move = async (p: PartnerProjectDTO, next: "LIVRE" | "PAYE" | "ANNULE") => {
    setCancelling(null);
    const res = await partnersApi.setProjectStatus(p.id, next);
    if (!res.ok || !res.data?.project) {
      // 409 : le projet a changé entre-temps (devis annulé, paiement reçu…) → liste rechargée.
      if (res.status === 409) void load();
      return setMessage({ tone: "error", text: `${p.title} : ${res.error}` });
    }
    const updated = res.data.project;
    setProjects((list) => list.map((x) => (x.id === p.id ? updated : x)));
    setMessage({ tone: "success", text: `${p.title} : ${DONE[next]}` });
  };

  const advance = (p: PartnerProjectDTO) => {
    const next = nextPartnerProjectStatus(p.status);
    if (next === "LIVRE" || next === "PAYE") void move(p, next);
  };

  return (
    <Dialog
      open={!!partner}
      onClose={onClose}
      size="xl"
      title={
        partner
          ? `Projets de ${isAnonymizedPartner(partner) ? `${PARTNER_DELETED_LABEL} (${partner.id})` : partner.companyName}`
          : "Projets"
      }
      description="Le partenaire voit ces projets dans son espace. Un projet payé rend sa commission disponible au retrait."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
          {canCreate && partner?.status === "VALIDE" && (
            <Button onClick={() => onCreate(partner)}>Nouveau projet</Button>
          )}
        </>
      }
    >
      {message && (
        <Notice tone={message.tone} className="mb-4">
          {message.text}
        </Notice>
      )}
      {cancelling && (
        <Notice tone="warning" title={`Annuler « ${cancelling.title} » ?`} className="mb-4">
          La commission {cancelling.status === "LIVRE" ? "en attente" : "prévisionnelle"} (
          {cancelling.commissionFCFA.toLocaleString("fr-FR")} FCFA) sera abandonnée. Le projet reste affiché, annulé.
          <span className="mt-3 flex gap-2">
            <Button size="sm" variant="danger" onClick={() => move(cancelling, "ANNULE")}>
              Annuler le projet
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setCancelling(null)}>
              Garder le projet
            </Button>
          </span>
        </Notice>
      )}
      <DataTable<PartnerProjectDTO>
        label="Projets du partenaire"
        rows={projects}
        loading={loading && !projects.length}
        rowKey={(p) => p.id}
        columns={columns}
        actions={[
          allowIf(canEdit, {
            label: "Marquer livré",
            icon: <Truck className="h-4 w-4" />,
            hidden: (p) => p.status !== "EN_COURS",
            onClick: advance,
          }),
          allowIf(canEdit, {
            label: "Marquer payé",
            icon: <CheckCircle2 className="h-4 w-4" />,
            tone: "primary",
            hidden: (p) => p.status !== "LIVRE",
            onClick: advance,
          }),
          allowIf(canEdit, {
            label: "Annuler le projet",
            icon: <Ban className="h-4 w-4" />,
            tone: "danger",
            hidden: (p) => !partnerProjectLifecycle.can(p.status, "ANNULE"),
            onClick: (p) => setCancelling(p),
          }),
        ]}
        empty={{
          icon: <FolderKanban className="h-5 w-5" />,
          title: "Aucun projet",
          text: "Enregistrez les affaires apportées par ce partenaire pour suivre ses commissions.",
        }}
      />
    </Dialog>
  );
};
