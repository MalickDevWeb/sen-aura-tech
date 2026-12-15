import React from "react";
import { ConfirmDialog } from "@/shared/ui";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";

interface BulkDeleteProspectsDialogProps {
  deleting: AmbassadorProspectDTO | null;
  bulkCount: number;
  bulkOpen: boolean;
  loading: boolean;
  onCloseDelete: () => void;
  onCloseBulk: () => void;
  onConfirmDelete: () => void | Promise<void>;
  onConfirmBulkDelete: () => void | Promise<void>;
}

export const ProspectDeleteDialogs: React.FC<BulkDeleteProspectsDialogProps> = ({
  deleting,
  bulkCount,
  bulkOpen,
  loading,
  onCloseDelete,
  onCloseBulk,
  onConfirmDelete,
  onConfirmBulkDelete,
}) => (
  <>
    <ConfirmDialog
      open={!!deleting}
      onClose={onCloseDelete}
      onConfirm={onConfirmDelete}
      title="Supprimer ce prospect ?"
      message={
        deleting
          ? `« ${deleting.companyName} » ne sera plus protégé à votre matricule : un autre ambassadeur pourra le déclarer.`
          : ""
      }
      confirmLabel="Supprimer"
      danger
      loading={loading}
    />
    <ConfirmDialog
      open={bulkOpen}
      onClose={onCloseBulk}
      danger
      loading={loading}
      title={`Supprimer ${bulkCount} prospect(s) ?`}
      message="Les prospects sélectionnés ne seront plus protégés à votre matricule."
      confirmLabel="Supprimer"
      onConfirm={onConfirmBulkDelete}
    />
  </>
);
