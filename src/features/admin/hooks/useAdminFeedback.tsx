/**
 * Confirmation des actions de l'espace admin via le ConfirmDialog partagé (suppression → danger).
 * Les bandeaux de résultat utilisent `useNotice` de la bibliothèque partagée.
 */
import React, { useCallback, useState } from "react";
import { ConfirmDialog } from "@/shared/ui";

interface ConfirmRequest {
  title: string;
  message?: React.ReactNode;
  content?: React.ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function useAdminConfirm() {
  const [req, setReq] = useState<ConfirmRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const close = useCallback(() => {
    if (!busy) setReq(null);
  }, [busy]);

  const confirmDialog = (
    <ConfirmDialog
      open={!!req}
      onClose={close}
      title={req?.title ?? ""}
      message={req?.message}
      children={req?.content}
      confirmLabel={req?.confirmLabel ?? (req?.danger ? "Supprimer" : "Confirmer")}
      danger={req?.danger}
      loading={busy}
      onConfirm={async () => {
        if (!req) return;
        setBusy(true);
        try {
          await req.onConfirm();
        } finally {
          setBusy(false);
          setReq(null);
        }
      }}
    />
  );
  return { confirm: setReq, confirmDialog };
}
