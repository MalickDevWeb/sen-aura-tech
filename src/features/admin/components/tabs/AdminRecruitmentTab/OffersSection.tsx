/**
 * Offres de recrutement (contenu.recrutement) : création (brouillon), modification, publication, « pourvue »,
 * fermeture ou republication selon le cycle (offerLifecycle : seules les actions permises sont proposées).
 */
import React, { useState } from "react";
import { Archive, Briefcase, CheckCircle2, Megaphone, Pencil, PlusCircle, RefreshCw, Users } from "lucide-react";
import { OFFER_STATUS_LABELS, offerLifecycle, type OfferTargetStatus } from "@/domains/contenu";
import { recrutementApi } from "@/services/api/endpoints/recrutement";
import type { RecruitmentOfferDTO } from "@/services/api/contract/domains/recrutement";
import { allowIf } from "@/shared/shell";
import { Button, Card, CardHeader, DataTable, type DataTableAction, runBatchAction, useNotice } from "@/shared/ui";
import { offerColumns } from "./labels";
import { useOffers } from "./useOffers";
import { OfferFormDialog } from "./OfferFormDialog";

interface Props {
  canCreate: boolean;
  canEdit: boolean;
  /** Ouvre les candidatures filtrées sur l'offre (absent si le rôle ne lit pas les candidatures). */
  onShowCandidates?: (offerId: string) => void;
}

const MOVES: { to: OfferTargetStatus; label: (o: RecruitmentOfferDTO) => string; icon: React.ReactNode }[] = [
  {
    to: "PUBLIEE",
    label: (o) => (o.status === "BROUILLON" ? "Publier" : "Republier"),
    icon: <Megaphone className="h-4 w-4" />,
  },
  { to: "POURVUE", label: () => "Marquer pourvue", icon: <CheckCircle2 className="h-4 w-4" /> },
  { to: "FERMEE", label: () => "Fermer", icon: <Archive className="h-4 w-4" /> },
];

export const OffersSection: React.FC<Props> = ({ canCreate, canEdit, onShowCandidates }) => {
  const { offers, loading, error, reload, upsert } = useOffers();
  const { notify, noticeEl } = useNotice();
  const [editing, setEditing] = useState<RecruitmentOfferDTO | null | undefined>(undefined);

  const move = async (o: RecruitmentOfferDTO, to: OfferTargetStatus) => {
    const res = await recrutementApi.setOfferStatus(o.id, { status: to });
    if (!res.ok || !res.data) {
      if (res.status === 409) void reload();
      return notify("error", `${o.title} : ${res.error}`);
    }
    upsert(res.data.offer);
    notify("success", `${o.title} : ${OFFER_STATUS_LABELS[to].toLowerCase()}.`);
  };

  const actions: DataTableAction<RecruitmentOfferDTO>[] = [
    ...(onShowCandidates
      ? [
          {
            label: "Candidatures",
            icon: <Users className="h-4 w-4" />,
            onClick: (o: RecruitmentOfferDTO) => onShowCandidates(o.id),
          },
        ]
      : []),
    allowIf(canEdit, { label: "Modifier", icon: <Pencil className="h-4 w-4" />, onClick: setEditing }),
    ...MOVES.map(({ to, label, icon }) =>
      allowIf(canEdit, {
        label,
        icon,
        onClick: (o: RecruitmentOfferDTO) => void move(o, to),
        hidden: (o: RecruitmentOfferDTO) => !offerLifecycle.can(o.status, to),
      }),
    ),
  ];

  const bulkClose = async (rows: RecruitmentOfferDTO[], clear: () => void) => {
    const res = await runBatchAction(rows, async (o) => {
      const r = await recrutementApi.setOfferStatus(o.id, { status: "FERMEE" });
      if (r.ok && r.data) upsert(r.data.offer);
      return r;
    });
    if (res.failed > 0) notify("error", `${res.succeeded} fermée(s), ${res.failed} échec(s) : ${res.firstError}`);
    else notify("success", `${res.succeeded} offre(s) fermée(s).`);
    clear();
  };

  return (
    <Card padding="lg">
      {noticeEl}
      <CardHeader
        title={`Offres (${offers.length})`}
        action={
          <span className="flex gap-2">
            {canCreate && (
              <Button
                size="sm"
                variant="outline"
                icon={<PlusCircle className="h-4 w-4" />}
                onClick={() => setEditing(null)}
              >
                Nouvelle offre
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
        <p role="alert" className="mb-4 text-[13.5px] text-danger-600">
          Offres indisponibles : {error}
        </p>
      )}
      <DataTable
        pageSize={10}
        label="Offres de recrutement"
        rows={offers}
        loading={loading && !offers.length}
        rowKey={(o) => o.id}
        columns={offerColumns}
        searchText={(o) => `${o.id} ${o.title} ${o.location}`}
        searchPlaceholder="Titre, lieu ou numéro…"
        filters={[
          { id: "ALL", label: "Toutes" },
          ...(["BROUILLON", "PUBLIEE", "POURVUE", "FERMEE"] as const).map((s) => ({
            id: s,
            label: OFFER_STATUS_LABELS[s],
            match: (o: RecruitmentOfferDTO) => o.status === s,
          })),
        ]}
        actions={actions}
        canSelect={(o) => offerLifecycle.can(o.status, "FERMEE")}
        bulkActions={
          canEdit
            ? [{ label: "Fermer", icon: <Archive className="h-4 w-4" />, tone: "danger", onClick: bulkClose }]
            : undefined
        }
        empty={{
          icon: <Briefcase className="h-5 w-5" />,
          title: "Aucune offre",
          text: "Créez une offre d'emploi, de stage, freelance ou de bénévolat, puis publiez-la.",
        }}
      />
      {editing !== undefined && (
        <OfferFormDialog
          key={editing?.id ?? "new"}
          offer={editing}
          onClose={() => setEditing(undefined)}
          onSaved={(offer, created) => {
            upsert(offer);
            setEditing(undefined);
            notify(
              "success",
              created ? `Brouillon ${offer.id} créé : publiez-le pour l'ouvrir.` : `Offre ${offer.id} enregistrée.`,
            );
          }}
        />
      )}
    </Card>
  );
};
