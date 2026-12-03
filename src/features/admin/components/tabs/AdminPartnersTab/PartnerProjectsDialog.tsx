/**
 * Projets d'un partenaire (admin) : liste (GET /api/partners/projects?partnerId=) et avancement
 * EN_COURS → LIVRE → PAYE (PUT /api/v1/partenaires/admin/projets/:id/statut). PAYE rend la commission acquise.
 */
import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FolderKanban, Truck } from "lucide-react";
import { PARTNER_PROJECT_STATUS_LABELS, nextPartnerProjectStatus } from "@/domains/partenaires";
import type { PartnerDTO, PartnerProjectDTO } from "@/services/api/contract/domains/quotes";
import { partnersApi } from "@/services/api/endpoints/partners";
import { Button, DataTable, Dialog, Notice, PriceDisplay, type DataTableColumn } from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { formatDate } from "@/shared/utils/format";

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

interface Props {
  partner: PartnerDTO | null;
  onClose: () => void;
  onCreate: (partner: PartnerDTO) => void;
}

export const PartnerProjectsDialog: React.FC<Props> = ({ partner, onClose, onCreate }) => {
  const [projects, setProjects] = useState<PartnerProjectDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const partnerId = partner?.id;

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
    setProjects([]);
    void load();
  }, [load]);

  const advance = async (p: PartnerProjectDTO) => {
    const next = nextPartnerProjectStatus(p.status);
    if (next !== "LIVRE" && next !== "PAYE") return;
    const res = await partnersApi.setProjectStatus(p.id, next);
    if (!res.ok || !res.data?.project) return setMessage({ tone: "error", text: `${p.title} : ${res.error}` });
    const updated = res.data.project;
    setProjects((list) => list.map((x) => (x.id === p.id ? updated : x)));
    setMessage({
      tone: "success",
      text:
        next === "PAYE"
          ? `${p.title} : payé. La commission est acquise et entre dans le solde du partenaire.`
          : `${p.title} : livré au client (commission en attente du paiement).`,
    });
  };

  return (
    <Dialog
      open={!!partner}
      onClose={onClose}
      size="xl"
      title={partner ? `Projets de ${partner.companyName}` : "Projets"}
      description="Le partenaire voit ces projets dans son espace. Un projet payé rend sa commission disponible au retrait."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
          {partner?.status === "VALIDE" && <Button onClick={() => onCreate(partner)}>Nouveau projet</Button>}
        </>
      }
    >
      {message && (
        <Notice tone={message.tone} className="mb-4">
          {message.text}
        </Notice>
      )}
      <DataTable
        label="Projets du partenaire"
        rows={projects}
        loading={loading && !projects.length}
        rowKey={(p) => p.id}
        columns={columns}
        actions={[
          {
            label: "Marquer livré",
            icon: <Truck className="h-4 w-4" />,
            hidden: (p) => p.status !== "EN_COURS",
            onClick: advance,
          },
          {
            label: "Marquer payé",
            icon: <CheckCircle2 className="h-4 w-4" />,
            tone: "primary",
            hidden: (p) => p.status !== "LIVRE",
            onClick: advance,
          },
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
