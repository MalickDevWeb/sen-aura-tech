import React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "./Dialog";

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: React.ReactNode;
  message?: React.ReactNode;
  confirmLabel?: string;
  /** Action destructrice (suppression) : bouton rouge */
  danger?: boolean;
  loading?: boolean;
  children?: React.ReactNode;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirmer",
  danger,
  loading,
  children,
}) => (
  <Dialog
    open={open}
    onClose={onClose}
    size="sm"
    title={
      <span className="flex items-center gap-2">
        {danger && <AlertTriangle className="h-5 w-5 text-danger-500" aria-hidden="true" />}
        {title}
      </span>
    }
    description={message}
    footer={
      <>
        <Button variant="ghost" onClick={onClose}>
          Annuler
        </Button>
        <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading} data-autofocus>
          {confirmLabel}
        </Button>
      </>
    }
  >
    {children}
  </Dialog>
);
