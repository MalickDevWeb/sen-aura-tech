/**
 * Candidatures reçues (contenu.talents) : filtres objet / statut / offre et recherche envoyés au serveur, pagination
 * du serveur (20 par page), panneau de détail avec décision (statut + note interne) si le rôle le permet.
 */
import React, { useMemo, useState } from "react";
import { Eye, Inbox, RefreshCw, Trash2 } from "lucide-react";
import type { CvPurpose, CvStatus } from "@/domains/contenu";
import type { CvSubmissionDTO } from "@/services/api/contract/domains/recrutement";
import { Button, Card, CardHeader, DataTable, Notice, Pager, Select } from "@/shared/ui";
import { PURPOSE_OPTIONS, STATUS_OPTIONS, submissionColumns } from "./labels";
import { useSubmissions } from "./useSubmissions";
import { useOffers } from "./useOffers";
import { SubmissionDetailPage } from "./SubmissionDetailPage";
import { useSubmissionTrash } from "./useSubmissionTrash";

interface Props {
  canDecide: boolean;
  canDelete: boolean;
  /** Le rôle lit-il la liste des offres (contenu.recrutement) ? Sinon, filtre sur les offres des lignes affichées. */
  canReadOffers: boolean;
  offerId?: string;
  onOfferIdChange: (offerId: string | undefined) => void;
}

export const SubmissionsSection: React.FC<Props> = ({
  canDecide,
  canDelete,
  canReadOffers,
  offerId,
  onOfferIdChange,
}) => {
  const list = useSubmissions(offerId);
  const { offers } = useOffers(canReadOffers);
  const [openId, setOpenId] = useState<string | null>(null);
  const trash = useSubmissionTrash(list.remove, setOpenId);

  // Offres connues : liste de l'équipe, complétée par celles des candidatures affichées.
  const offerOptions = useMemo(() => {
    const known = new Map(offers.map((o) => [o.id, o.title]));
    for (const c of list.submissions)
      if (c.offerId && !known.has(c.offerId)) known.set(c.offerId, c.offerTitle ?? c.offerId);
    return [...known].map(([value, title]) => ({ value, label: `${title} (${value})` }));
  }, [offers, list.submissions]);

  const pageCount = Math.max(1, Math.ceil(list.total / list.pageSize));
  const narrowed = !!(list.purpose || list.status || offerId || list.search.trim());
  if (openId) {
    return (
      <SubmissionDetailPage
        id={openId}
        canDecide={canDecide}
        canDelete={canDelete}
        onClose={() => setOpenId(null)}
        onDecided={list.replace}
        onDeleted={(id) => {
          list.remove(id);
          setOpenId(null);
        }}
      />
    );
  }

  const filters = (
    <>
      <Select
        aria-label="Objet"
        value={list.purpose ?? ""}
        placeholder="Tous les objets"
        options={PURPOSE_OPTIONS}
        onChange={(e) => list.setPurpose((e.target.value || undefined) as CvPurpose | undefined)}
      />
      <Select
        aria-label="Statut"
        value={list.status ?? ""}
        placeholder="Tous les statuts"
        options={STATUS_OPTIONS}
        onChange={(e) => list.setStatus((e.target.value || undefined) as CvStatus | undefined)}
      />
      <Select
        aria-label="Offre"
        value={offerId ?? ""}
        placeholder="Toutes les offres"
        options={offerOptions}
        onChange={(e) => {
          onOfferIdChange(e.target.value || undefined);
          list.setPage(1);
        }}
      />
    </>
  );

  return (
    <Card padding="lg">
      <CardHeader
        title={`Candidatures (${list.total})`}
        action={
          <Button
            size="sm"
            variant="ghost"
            icon={<RefreshCw className="h-4 w-4" />}
            loading={list.loading}
            onClick={list.reload}
          >
            Actualiser
          </Button>
        }
      />
      {list.error && <Notice tone="error">Candidatures indisponibles : {list.error}</Notice>}
      {trash.noticeEl}
      <div className="space-y-4">
        <DataTable
          label="Candidatures reçues"
          rows={list.submissions}
          loading={list.loading && !list.submissions.length}
          rowKey={(c) => c.id}
          columns={submissionColumns}
          searchText={(c) => `${c.fullName} ${c.email} ${c.speciality}`}
          searchPlaceholder="Nom, e-mail ou spécialité…"
          search={list.search}
          onSearchChange={list.setSearch}
          toolbar={filters}
          actions={[
            { label: "Ouvrir", icon: <Eye className="h-4 w-4" />, onClick: (c: CvSubmissionDTO) => setOpenId(c.id) },
            ...(canDelete
              ? [
                  {
                    label: "Supprimer",
                    icon: <Trash2 className="h-4 w-4" />,
                    tone: "danger" as const,
                    onClick: trash.removeOne,
                  },
                ]
              : []),
          ]}
          bulkActions={
            canDelete
              ? [
                  {
                    label: "Supprimer définitivement",
                    icon: <Trash2 className="h-4 w-4" />,
                    tone: "danger",
                    onClick: trash.removeMany,
                  },
                ]
              : undefined
          }
          empty={{
            icon: <Inbox className="h-5 w-5" />,
            title: narrowed ? "Aucun résultat" : "Aucune candidature",
            text: narrowed
              ? "Aucune candidature ne correspond à ces filtres."
              : "Les candidatures déposées sur la page « Rejoindre » apparaîtront ici.",
          }}
        />
        {pageCount > 1 && (
          <Pager
            label="Candidatures reçues"
            current={list.page - 1}
            size={list.pageSize}
            total={list.total}
            pageCount={pageCount}
            setPage={(p) => list.setPage(p + 1)}
          />
        )}
      </div>
      {trash.confirmDialog}
    </Card>
  );
};
