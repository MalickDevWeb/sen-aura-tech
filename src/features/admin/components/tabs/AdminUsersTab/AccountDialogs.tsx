/** Comptes & rôles : PIN initial d'un compte créé et console de réinitialisation d'un PIN. */
import React from "react";
import { BadgeCheck } from "lucide-react";
import { AdminPinResetConsole } from "@/features/auth";
import { Button, Dialog } from "@/shared/ui";

interface AccountDialogsProps {
  createdPin: { name: string; pin: string } | null;
  setCreatedPin: (v: { name: string; pin: string } | null) => void;
  pinTarget: { phone?: string; name?: string } | null;
  setPinTarget: (v: { phone?: string; name?: string } | null) => void;
  onPinReset: () => void;
}

export const AccountDialogs: React.FC<AccountDialogsProps> = ({
  createdPin,
  setCreatedPin,
  pinTarget,
  setPinTarget,
  onPinReset,
}) => (
  <>
    <Dialog
      open={!!createdPin}
      onClose={() => setCreatedPin(null)}
      size="sm"
      title="Compte créé"
      description={createdPin ? `Code PIN initial de ${createdPin.name} (affiché une seule fois) :` : undefined}
      footer={<Button onClick={() => setCreatedPin(null)}>Terminé</Button>}
    >
      <p className="flex items-center justify-center gap-2 rounded-2xl border border-gold-300 bg-gold-50 py-4 text-[30px] font-extrabold tracking-[0.3em] text-navy-900">
        <BadgeCheck className="h-6 w-6 text-gold-600" aria-hidden="true" />
        {createdPin?.pin}
      </p>
    </Dialog>

    <Dialog
      open={!!pinTarget}
      onClose={() => setPinTarget(null)}
      size="xl"
      title="Réinitialiser un code PIN"
      description="Un nouveau code est enregistré par le serveur puis envoyé par WhatsApp."
    >
      {pinTarget && (
        <AdminPinResetConsole
          embedded
          initialPhone={pinTarget.phone}
          initialName={pinTarget.name}
          onReset={onPinReset}
        />
      )}
    </Dialog>
  </>
);
