/** Avis & fiabilité (admin) : confirmation de la suspension / réactivation d'un compte. */
import React from "react";
import { Ban, RotateCcw } from "lucide-react";
import { Button, Dialog } from "@/shared/ui";
import { RELIABILITY_LABELS } from "@/domains/avis";
import type { ReliabilityRowDTO } from "@/services/api/contract/domains/reviews";

interface AccountStatusDialogProps {
  confirm: ReliabilityRowDTO | null;
  onClose: () => void;
  busy: boolean;
  toggleAccount: (row: ReliabilityRowDTO) => Promise<void>;
}

export const AccountStatusDialog: React.FC<AccountStatusDialogProps> = ({ confirm, onClose, busy, toggleAccount }) => (
  <Dialog
    open={!!confirm}
    onClose={onClose}
    size="sm"
    title={
      confirm?.accountStatus === "SUSPENDED"
        ? `Réactiver le compte de ${confirm?.name} ?`
        : `Suspendre le compte de ${confirm?.name} ?`
    }
    description={
      confirm?.accountStatus === "SUSPENDED"
        ? "La personne pourra de nouveau se connecter et recevoir des demandes."
        : "La personne ne pourra plus se connecter ni recevoir de demandes jusqu'à sa réactivation. Ses données sont conservées."
    }
    footer={
      <>
        <Button variant="ghost" onClick={onClose}>
          Annuler
        </Button>
        <Button
          variant={confirm?.accountStatus === "SUSPENDED" ? "secondary" : "danger"}
          loading={busy}
          icon={
            confirm?.accountStatus === "SUSPENDED" ? <RotateCcw className="h-4 w-4" /> : <Ban className="h-4 w-4" />
          }
          onClick={() => confirm && void toggleAccount(confirm)}
        >
          {confirm?.accountStatus === "SUSPENDED" ? "Réactiver" : "Suspendre"}
        </Button>
      </>
    }
  >
    {confirm && (
      <p className="text-[14px] text-ink-700">
        Fiabilité : <strong>{RELIABILITY_LABELS[confirm.level]}</strong> — {confirm.average.toLocaleString("fr-FR")} / 5
        sur {confirm.count} avis.
      </p>
    )}
  </Dialog>
);
