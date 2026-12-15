/**
 * Partenaires (admin) : liste, validation / refus / suspension / remise en attente selon le cycle de la fiche
 * (partnerLifecycle, 409 sinon), « Prévenir sur WhatsApp » après une décision, « Voir comme » quand la fiche est
 * reliée à un compte, et projets apportés EN_COURS → LIVRE → PAYE (usePartnerProjectTools).
 */
import React, { useCallback, useEffect, useState } from "react";
import { useRights, viewAsActions } from "@/shared/shell";
import { Handshake, PlusCircle, RefreshCw, Trash2 } from "lucide-react";
import { partnersApi } from "@/services/api/endpoints/partners";
import type { PartnerDTO } from "@/services/api/contract/domains/quotes";
import { Button, Card, CardHeader, DataTable, Notice, useNotice } from "@/shared/ui";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import type { AdminDashboardProps } from "../../../types";
import { partnerColumns as columns } from "./columns";
import { usePartnerProjectTools } from "./usePartnerProjectTools";
import { isAnonymizedPartner } from "@/domains/partenaires";
import { usePartnerStatus } from "./usePartnerStatus";
import { useBulkPartnerTrash, usePartnerTrash } from "./usePartnerTrash";
import { partnerActions } from "./partnerActions";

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
    remove: ["partenaires.partenaires", "supprimer"],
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

  const setStatus = usePartnerStatus(setPartners, reload, notify);
  const trashPartner = usePartnerTrash(confirm, reload, notify);
  const bulkTrashPartners = useBulkPartnerTrash(confirm, reload, notify);
  const actions = partnerActions({
    can,
    projects,
    confirm,
    setStatus,
    trashPartner,
    viewSpace: async (p) => {
      if (!p.userId) return;
      const res = await viewAsActions.start(p.userId, { tab: "partners" });
      if (!res.ok) notify("error", `Impossible d'ouvrir l'espace de ${p.contactName} : ${res.error}`);
      else window.scrollTo({ top: 0 });
    },
  });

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
          canSelect={(p) => !isAnonymizedPartner(p)}
          bulkActions={
            can.remove
              ? [
                  {
                    label: "Mettre à la corbeille",
                    icon: <Trash2 className="h-4 w-4" />,
                    tone: "danger",
                    onClick: bulkTrashPartners,
                  },
                ]
              : undefined
          }
          actions={actions}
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
