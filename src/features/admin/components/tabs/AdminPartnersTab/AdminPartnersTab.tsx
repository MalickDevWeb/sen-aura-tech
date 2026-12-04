/**
 * Partenaires (admin) : liste des fiches (partnersApi.list), validation / refus / suspension / remise en attente
 * (partnersApi.setStatus, revalidé avec `partnerStatusSchema`) selon le cycle de la fiche (`partnerLifecycle` : seuls
 * les changements permis sont proposés ; 409 sinon), et consultation de l'espace du partenaire
 * (« Voir comme », lecture seule) quand la fiche est reliée à un compte. Projets apportés : création et
 * avancement EN_COURS → LIVRE → PAYE (usePartnerProjectTools, routes /api/v1/partenaires/admin/projets).
 */
import React, { useCallback, useEffect, useState } from "react";
import { useRights, viewAsActions } from "@/shared/shell";
import { CheckCircle2, Eye, FolderKanban, Handshake, PauseCircle, PlusCircle, RefreshCw, XCircle } from "lucide-react";
import { partnersApi } from "@/services/api/endpoints/partners";
import { partnerStatusSchema, type PartnerDTO } from "@/services/api/contract/domains/quotes";
import { validate } from "@/shared/validation";
import { Button, Card, CardHeader, DataTable, Notice, useNotice } from "@/shared/ui";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { allowIf } from "../../../hooks/teamGate";
import type { AdminDashboardProps } from "../../../types";
import { partnerColumns as columns } from "./columns";
import { usePartnerProjectTools } from "./usePartnerProjectTools";
import { isAnonymizedPartner, partnerLifecycle } from "@/domains/partenaires";

/** Action de statut proposée seulement si le cycle la permet (fiche non anonymisée). */
const canMove = (p: PartnerDTO, to: PartnerDTO["status"]) =>
  !isAnonymizedPartner(p) && partnerLifecycle.can(p.status, to);

export const AdminPartnersTab: React.FC<AdminDashboardProps> = () => {
  const { notify, noticeEl } = useNotice();
  const { confirm, confirmDialog } = useAdminConfirm();
  const [partners, setPartners] = useState<PartnerDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const projects = usePartnerProjectTools(partners, notify);
  const can = useRights({
    read: ["partenaires.partenaires", "lire"],
    decide: ["partenaires.partenaires", "valider"],
    projects: ["partenaires.projets", "lire"],
    createProject: ["partenaires.projets", "creer"],
    viewAs: "superAdmin",
  });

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
    if (can.read) void reload();
  }, [reload, can.read]);

  const setStatus = async (p: PartnerDTO, status: PartnerDTO["status"], done: string) => {
    const checked = validate(partnerStatusSchema, { status });
    if (!checked.ok) return notify("error", checked.errors.status || "Statut invalide.");
    const res = await partnersApi.setStatus(p.id, checked.data.status);
    if (!res.ok || !res.data?.partner) {
      // 409 : fiche anonymisée entre-temps ou statut changé ailleurs (transition hors cycle) → liste rechargée.
      if (res.status === 409) void reload();
      return notify("error", `${p.companyName} : ${res.error}`);
    }
    const updated = res.data.partner;
    setPartners((list) => list.map((x) => (x.id === p.id ? updated : x)));
    notify("success", done);
  };

  const viewSpace = async (p: PartnerDTO) => {
    if (!p.userId) return;
    const res = await viewAsActions.start(p.userId, { tab: "partners" });
    if (!res.ok) notify("error", `Impossible d'ouvrir l'espace de ${p.contactName} : ${res.error}`);
    else window.scrollTo({ top: 0 });
  };
  // Sans « partenaires.partenaires : lire », ni liste ni actions (les projets se gèrent depuis une fiche partenaire).
  if (!can.read) return <Notice tone="info">Votre rôle ne donne pas accès à la liste des partenaires.</Notice>;
  return (
    <div className="space-y-5">
      {noticeEl}
      <Card padding="lg">
        <CardHeader
          title={error || loading ? "Partenaires" : `Partenaires (${partners.length})`}
          action={
            <span className="flex gap-2">
              {can.createProject && (
                <Button
                  size="sm"
                  variant="outline"
                  icon={<PlusCircle className="h-4 w-4" />}
                  onClick={() => projects.openCreate()}
                >
                  Nouveau projet
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                icon={<RefreshCw className="h-4 w-4" />}
                loading={loading}
                onClick={reload}
              >
                Actualiser
              </Button>
            </span>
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
        <DataTable<PartnerDTO>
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
            { id: "ANONYME", label: "Comptes supprimés", match: isAnonymizedPartner },
          ]}
          actions={[
            allowIf(can.projects, {
              label: "Projets & commissions",
              icon: <FolderKanban className="h-4 w-4" />,
              hidden: (p) => p.status !== "VALIDE" && p.status !== "SUSPENDU",
              onClick: projects.openProjects,
            }),
            allowIf(can.viewAs, {
              label: "Voir son espace",
              icon: <Eye className="h-4 w-4" />,
              hidden: (p) => !p.userId || p.status !== "VALIDE",
              onClick: viewSpace,
            }),
            allowIf(can.decide, {
              label: (p0) => (p0.status === "SUSPENDU" ? "Réactiver" : "Valider"),
              icon: <CheckCircle2 className="h-4 w-4" />,
              hidden: (p) => !canMove(p, "VALIDE"),
              onClick: (p) =>
                setStatus(
                  p,
                  "VALIDE",
                  p.status === "SUSPENDU"
                    ? `Badge de ${p.companyName} réactivé.`
                    : `${p.companyName} est désormais partenaire validé.`,
                ),
            }),
            allowIf(can.decide, {
              label: "Suspendre le badge",
              icon: <PauseCircle className="h-4 w-4" />,
              tone: "danger",
              hidden: (p) => !canMove(p, "SUSPENDU"),
              onClick: (p) =>
                confirm({
                  title: "Suspendre ce partenaire ?",
                  message: `Le badge de ${p.companyName} sera affiché « suspendu, non valable » à toute personne qui le scanne.`,
                  confirmLabel: "Suspendre",
                  danger: true,
                  onConfirm: () => setStatus(p, "SUSPENDU", `Badge de ${p.companyName} suspendu.`),
                }),
            }),
            allowIf(can.decide, {
              label: "Remettre en attente",
              icon: <PauseCircle className="h-4 w-4" />,
              hidden: (p) => !canMove(p, "EN_ATTENTE"),
              onClick: (p) => setStatus(p, "EN_ATTENTE", `${p.companyName} remis en attente.`),
            }),
            allowIf(can.decide, {
              label: "Refuser",
              icon: <XCircle className="h-4 w-4" />,
              tone: "danger",
              hidden: (p) => !canMove(p, "REFUSE"),
              onClick: (p) =>
                confirm({
                  title: "Refuser ce partenaire ?",
                  message: `La demande de ${p.companyName} sera marquée comme refusée.`,
                  confirmLabel: "Refuser",
                  danger: true,
                  onConfirm: () => setStatus(p, "REFUSE", `Demande de ${p.companyName} refusée.`),
                }),
            }),
          ]}
          empty={{
            icon: <Handshake className="h-5 w-5" />,
            title: "Aucun partenaire",
            text: "Les demandes de partenariat apparaîtront ici.",
          }}
        />
      </Card>
      {confirmDialog}
      {projects.dialogs}
    </div>
  );
};
