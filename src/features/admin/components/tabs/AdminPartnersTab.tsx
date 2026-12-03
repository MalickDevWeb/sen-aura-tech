/**
 * Partenaires (admin) : liste des fiches (partnersApi.list), validation / refus / remise en attente
 * (partnersApi.setStatus, revalidé avec `partnerStatusSchema`), et consultation de l'espace du partenaire
 * (« Voir comme », lecture seule) quand la fiche est reliée à un compte.
 */
import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, Handshake, PauseCircle, RefreshCw, XCircle } from "lucide-react";
import { partnersApi } from "@/services/api/endpoints/partners";
import { partnerStatusSchema, type PartnerDTO } from "@/services/api/contract/domains/quotes";
import { validate } from "@/shared/validation";
import { store } from "@/shared/state/store";
import {
  Button,
  Card,
  CardHeader,
  StatusBadge,
  UserAvatar,
  DataTable,
  type DataTableColumn,
  useNotice,
} from "@/shared/ui";
import { timeAgo } from "@/shared/utils/format";
import { useAdminConfirm } from "../../hooks/useAdminFeedback";
import type { AdminDashboardProps } from "../../types";
import { PartnerBadgeCard } from "@/features/partners";

export const AdminPartnersTab: React.FC<AdminDashboardProps> = () => {
  const { notify, noticeEl } = useNotice();
  const { confirm, confirmDialog } = useAdminConfirm();
  const [partners, setPartners] = useState<PartnerDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await partnersApi.list();
    if (res.ok && Array.isArray(res.data?.partners)) {
      setPartners(res.data.partners);
      setError(null);
    } else setError(res.error || "Partenaires indisponibles.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const setStatus = async (p: PartnerDTO, status: PartnerDTO["status"], done: string) => {
    const checked = validate(partnerStatusSchema, { status });
    if (!checked.ok) return notify("error", checked.errors.status || "Statut invalide.");
    const res = await partnersApi.setStatus(p.id, checked.data.status);
    if (!res.ok || !res.data?.partner) return notify("error", `${p.companyName} : ${res.error}`);
    const updated = res.data.partner;
    setPartners((list) => list.map((x) => (x.id === p.id ? updated : x)));
    notify("success", done);
  };

  const viewSpace = async (p: PartnerDTO) => {
    if (!p.userId) return;
    const res = await store.startViewAs(p.userId, { tab: "partners" });
    if (!res.ok) notify("error", `Impossible d'ouvrir l'espace de ${p.contactName} : ${res.error}`);
    else window.scrollTo({ top: 0 });
  };

  const columns: DataTableColumn<PartnerDTO>[] = [
    {
      key: "partner",
      header: "Partenaire",
      primary: true,
      render: (p) => (
        <span className="flex min-w-0 items-center gap-3">
          <UserAvatar name={p.companyName} size={36} />
          <span className="min-w-0 max-w-[12.5rem] 2xl:max-w-none">
            <span className="block truncate font-semibold text-navy-900">{p.companyName}</span>
            <span className="block truncate text-[12.5px] text-ink-600">{p.contactName}</span>
            {p.phone && <span className="block truncate text-[12px] text-ink-500">{p.phone}</span>}
          </span>
        </span>
      ),
    },
    {
      key: "type",
      header: "Partenariat",
      render: (p) => (
        <span className="block min-w-0 max-w-[13rem]">
          <span className="block truncate font-semibold">
            {[p.partnershipType, p.sector].filter(Boolean).join(" · ") || "—"}
          </span>
          {p.city && <span className="block text-[12.5px] text-ink-600">{p.city}</span>}
        </span>
      ),
    },
    {
      key: "status",
      header: "Statut",
      aside: true,
      render: (p) => (
        <span className="flex flex-col items-start gap-1">
          <StatusBadge status={p.status} label={p.status === "SUSPENDU" ? "Suspendu" : undefined} />
          {p.createdAt && (
            <span className="whitespace-nowrap text-[12px] text-ink-600">Demande {timeAgo(p.createdAt)}</span>
          )}
        </span>
      ),
    },
    {
      key: "badge",
      header: "Badge & QR",
      render: (p) =>
        p.status === "VALIDE" || p.status === "SUSPENDU" ? (
          <PartnerBadgeCard partner={p} compact />
        ) : (
          <span className="text-[12.5px] text-ink-500">Après validation</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      {noticeEl}
      <Card padding="lg">
        <CardHeader
          title={error || loading ? "Partenaires" : `Partenaires (${partners.length})`}
          action={
            <Button
              size="sm"
              variant="ghost"
              icon={<RefreshCw className="h-4 w-4" />}
              loading={loading}
              onClick={reload}
            >
              Actualiser
            </Button>
          }
        />
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-2xl border border-danger-500/40 bg-danger-500/10 p-4 text-[13.5px] text-navy-900"
          >
            Partenaires indisponibles : {error}
          </p>
        )}
        <DataTable
          pageSize={10}
          label="Partenaires"
          rows={partners}
          loading={loading && !partners.length}
          rowKey={(p) => p.id}
          columns={columns}
          searchText={(p) => `${p.companyName} ${p.contactName} ${p.phone} ${p.city}`}
          searchPlaceholder="Entreprise, contact ou ville…"
          filters={[
            { id: "ALL", label: "Tous" },
            { id: "EN_ATTENTE", label: "À valider", match: (p) => p.status === "EN_ATTENTE" },
            { id: "VALIDE", label: "Validés", match: (p) => p.status === "VALIDE" },
            { id: "SUSPENDU", label: "Suspendus", match: (p) => p.status === "SUSPENDU" },
            { id: "REFUSE", label: "Refusés", match: (p) => p.status === "REFUSE" },
          ]}
          actions={[
            {
              label: "Voir son espace",
              icon: <Eye className="h-4 w-4" />,
              hidden: (p) => !p.userId || p.status !== "VALIDE",
              onClick: viewSpace,
            },
            {
              label: (p0) => (p0.status === "SUSPENDU" ? "Réactiver" : "Valider"),
              icon: <CheckCircle2 className="h-4 w-4" />,
              hidden: (p) => p.status === "VALIDE",
              onClick: (p) =>
                setStatus(
                  p,
                  "VALIDE",
                  p.status === "SUSPENDU"
                    ? `Badge de ${p.companyName} réactivé.`
                    : `${p.companyName} est désormais partenaire validé.`,
                ),
            },
            {
              label: "Suspendre le badge",
              icon: <PauseCircle className="h-4 w-4" />,
              tone: "danger",
              hidden: (p) => p.status !== "VALIDE",
              onClick: (p) =>
                confirm({
                  title: "Suspendre ce partenaire ?",
                  message: `Le badge de ${p.companyName} sera affiché « suspendu, non valable » à toute personne qui le scanne.`,
                  confirmLabel: "Suspendre",
                  danger: true,
                  onConfirm: () => setStatus(p, "SUSPENDU", `Badge de ${p.companyName} suspendu.`),
                }),
            },
            {
              label: "Remettre en attente",
              icon: <PauseCircle className="h-4 w-4" />,
              hidden: (p) => p.status === "EN_ATTENTE",
              onClick: (p) => setStatus(p, "EN_ATTENTE", `${p.companyName} remis en attente.`),
            },
            {
              label: "Refuser",
              icon: <XCircle className="h-4 w-4" />,
              tone: "danger",
              hidden: (p) => p.status === "REFUSE",
              onClick: (p) =>
                confirm({
                  title: "Refuser ce partenaire ?",
                  message: `La demande de ${p.companyName} sera marquée comme refusée.`,
                  confirmLabel: "Refuser",
                  danger: true,
                  onConfirm: () => setStatus(p, "REFUSE", `Demande de ${p.companyName} refusée.`),
                }),
            },
          ]}
          empty={{
            icon: <Handshake className="h-5 w-5" />,
            title: "Aucun partenaire",
            text: "Les demandes de partenariat apparaîtront ici.",
          }}
        />
      </Card>
      {confirmDialog}
    </div>
  );
};
