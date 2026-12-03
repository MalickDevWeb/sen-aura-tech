import React from "react";
import { Clock3, RefreshCw, ShieldAlert } from "lucide-react";
import type { useAmbassador } from "../../hooks/useAmbassador";
import { Button, Card, EmptyState } from "@/shared/ui";

type AmbassadorState = ReturnType<typeof useAmbassador>;

interface AccountStatusCardProps {
  accountStatus: AmbassadorState["accountStatus"];
  accountMessage: AmbassadorState["accountMessage"];
  applicationStatus: AmbassadorState["applicationStatus"];
  onRetry: () => void;
  onNavigateToPublic?: () => void;
}

/** Écrans d'attente : chargement, erreur, candidature en cours ou compte non validé. */
export const AccountStatusCard: React.FC<AccountStatusCardProps> = ({
  accountStatus,
  accountMessage,
  applicationStatus,
  onRetry,
  onNavigateToPublic,
}) => {
  if (accountStatus === "loading") {
    return (
      <Card>
        <EmptyState
          icon={<RefreshCw className="h-5 w-5 animate-spin" />}
          title="Chargement de votre espace ambassadeur…"
        />
      </Card>
    );
  }

  const pending = applicationStatus === "EN_ATTENTE" || applicationStatus === "COMPLEMENT_DEMANDE";
  return (
    <Card padding="lg">
      <EmptyState
        icon={pending ? <Clock3 className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
        title={
          accountStatus === "error"
            ? "Votre espace ambassadeur n'a pas pu être chargé"
            : pending
              ? "Candidature en cours d'étude"
              : "Vous n'êtes pas encore ambassadeur validé"
        }
        text={
          <>
            {accountMessage}
            {accountStatus === "not-ambassador" &&
              !applicationStatus &&
              " Déposez votre candidature depuis la page « Programme Ambassadeurs » : votre matricule, votre carte et votre QR code personnels seront créés à sa validation."}
          </>
        }
        action={
          <div className="flex flex-wrap justify-center gap-2">
            {accountStatus === "error" && (
              <Button variant="outline" onClick={onRetry} icon={<RefreshCw className="h-4 w-4" />}>
                Réessayer
              </Button>
            )}
            {onNavigateToPublic && (
              <Button variant="secondary" onClick={onNavigateToPublic}>
                Programme Ambassadeurs
              </Button>
            )}
          </div>
        }
      />
    </Card>
  );
};
