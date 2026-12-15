import React from "react";
import { ConfirmDialog } from "@/shared/ui";
import type { PortfolioItemDTO } from "@/services/api/contract/domains/workspace";

interface PortfolioDeleteDialogsProps {
  toDelete: PortfolioItemDTO | null;
  bulkDeleteRows: { rows: PortfolioItemDTO[]; clear: () => void } | null;
  deleting: boolean;
  closeDelete: () => void;
  closeBulkDelete: () => void;
  onDelete: () => void;
  onBulkDelete: () => void;
}

export const PortfolioDeleteDialogs: React.FC<PortfolioDeleteDialogsProps> = ({
  toDelete,
  bulkDeleteRows,
  deleting,
  closeDelete,
  closeBulkDelete,
  onDelete,
  onBulkDelete,
}) => (
  <>
    <ConfirmDialog
      open={!!toDelete}
      onClose={closeDelete}
      onConfirm={onDelete}
      title="Supprimer cette réalisation ?"
      message={
        toDelete ? `« ${toDelete.title} » sera retirée de votre profil. Cette action est irréversible.` : undefined
      }
      confirmLabel="Supprimer"
      danger
      loading={deleting}
    />
    <ConfirmDialog
      open={!!bulkDeleteRows}
      onClose={closeBulkDelete}
      onConfirm={onBulkDelete}
      title={`Supprimer ${bulkDeleteRows?.rows.length ?? 0} réalisation(s) ?`}
      message="Les réalisations sélectionnées seront retirées de votre profil. Cette action est irréversible."
      confirmLabel="Supprimer"
      danger
      loading={deleting}
    />
  </>
);
