import React from "react";
import { CheckCircle2, ListChecks } from "lucide-react";
import { Button, Dialog } from "@/shared/ui";

interface RegisterPartnerSuccessProps {
  open: boolean;
  onClose: () => void;
  firstName: string;
  domain: string;
  partnerId: string;
  /** Candidature liée à un compte : ouvre l'espace client, où son statut est suivi. */
  onTrack?: () => void;
}

/** Confirmation de la candidature partenaire (référence PART-AAAA-NNNN renvoyée par le serveur). */
export const RegisterPartnerSuccess: React.FC<RegisterPartnerSuccessProps> = ({
  open,
  onClose,
  firstName,
  domain,
  partnerId,
  onTrack,
}) => (
  <Dialog open={open} onClose={onClose} size="sm" ariaLabel="Candidature envoyée">
    <div className="text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold-50 text-gold-600">
        <CheckCircle2 className="h-7 w-7" />
      </span>
      <h2 className="mt-4 text-[19px] font-extrabold text-navy-900">Candidature envoyée</h2>
      <p className="mt-2 text-[14px] text-ink-600">
        Merci {firstName}. Notre équipe étudie votre profil <strong>{domain}</strong> et vous recontacte par WhatsApp ou
        e-mail.
      </p>
      {partnerId && (
        <p className="mt-4 rounded-xl bg-ink-50 px-4 py-3 text-[13px] text-ink-700">
          Référence de candidature : <strong className="text-navy-900">{partnerId}</strong>
        </p>
      )}
      {onTrack ? (
        <div className="mt-6 flex flex-col gap-2">
          <Button fullWidth onClick={onTrack} icon={<ListChecks className="h-4 w-4" />}>
            Suivre ma candidature
          </Button>
          <Button fullWidth variant="ghost" onClick={onClose}>
            Fermer
          </Button>
        </div>
      ) : (
        <Button className="mt-6" fullWidth onClick={onClose}>
          Fermer
        </Button>
      )}
    </div>
  </Dialog>
);
