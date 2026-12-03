import React from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { Button, ConfirmDialog, Dialog } from "@/shared/ui";
import { useStableHandler } from "@/shared/hooks/useStableHandler";

export interface ConfirmConfig {
  title?: string;
  message: string;
  type?: "danger" | "info" | "success" | "warning";
  isAlert?: boolean;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

interface Props {
  config: ConfirmConfig | null;
  onClose: () => void;
}

const ICONS = {
  danger: <ShieldAlert className="h-5 w-5 text-danger-500" aria-hidden="true" />,
  success: <CheckCircle2 className="h-5 w-5 text-success-500" aria-hidden="true" />,
  warning: <AlertTriangle className="h-5 w-5 text-gold-600" aria-hidden="true" />,
  info: <Info className="h-5 w-5 text-navy-700" aria-hidden="true" />,
};

/**
 * Confirmation d'action pilotée par un objet de configuration
 * (`config = null` → fermée). Rendu via ConfirmDialog, ou Dialog à un seul
 * bouton pour les simples informations (`isAlert`).
 */
export const ActionConfirmModal: React.FC<Props> = ({ config, onClose }) => {
  const handleCancel = useStableHandler(() => {
    config?.onCancel?.();
    onClose();
  });

  if (!config) return null;

  const {
    title = config.isAlert ? "Information" : "Confirmation",
    message,
    type = "danger",
    isAlert = false,
    confirmText = isAlert ? "Compris" : "Confirmer",
    onConfirm,
  } = config;

  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  if (!isAlert) {
    return (
      <ConfirmDialog
        open
        onClose={handleCancel}
        onConfirm={handleConfirm}
        title={
          type === "danger" ? (
            title
          ) : (
            <span className="flex items-center gap-2">
              {ICONS[type]}
              {title}
            </span>
          )
        }
        message={<span className="whitespace-pre-line">{message}</span>}
        confirmLabel={confirmText}
        danger={type === "danger"}
      />
    );
  }

  return (
    <Dialog
      open
      onClose={handleCancel}
      size="sm"
      title={
        <span className="flex items-center gap-2">
          {ICONS[type]}
          {title}
        </span>
      }
      description={<span className="whitespace-pre-line">{message}</span>}
      footer={
        <Button variant={type === "danger" ? "danger" : "primary"} onClick={handleConfirm} data-autofocus>
          {confirmText}
        </Button>
      }
    >
      {null}
    </Dialog>
  );
};
