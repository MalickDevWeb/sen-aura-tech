import React, { useState } from "react";
import { Clock3, RefreshCw, Send, ShieldAlert } from "lucide-react";
import type { useAmbassador } from "../../hooks/useAmbassador";
import { Button, Card, EmptyState, Notice } from "@/shared/ui";
import { AmbassadorComplementModal } from "../../components/modals/AmbassadorComplementModal";

type AmbassadorState = ReturnType<typeof useAmbassador>;

interface AccountStatusCardProps {
  accountStatus: AmbassadorState["accountStatus"];
  accountMessage: AmbassadorState["accountMessage"];
  applicationStatus: AmbassadorState["applicationStatus"];
  onRetry: () => void;
  onNavigateToPublic?: () => void;
}

/** Écrans d'attente : chargement, erreur, candidature en cours (complément éventuel à envoyer) ou compte non validé. */
export const AccountStatusCard: React.FC<AccountStatusCardProps> = ({
  accountStatus,
  accountMessage,
  applicationStatus,
  onRetry,
  onNavigateToPublic,
}) => {
  const [complementOpen, setComplementOpen] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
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
  const complement = applicationStatus === "COMPLEMENT_DEMANDE";
  return (
    <Card padding="lg">
      {sent && (
        <Notice tone="success" onClose={() => setSent(null)} className="mb-4">
          {sent}
        </Notice>
      )}
      <EmptyState
        icon={pending ? <Clock3 className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
        title={
          accountStatus === "error"
            ? "Votre espace ambassadeur n'a pas pu être chargé"
            : complement
              ? "Complément demandé sur votre candidature"
              : pending
                ? "Candidature en cours d'étude"
                : "Vous n'êtes pas encore ambassadeur validé"
        }
        text={
          <>
            {accountMessage}
            {complement &&
              " L'équipe SEN AURA TECH attend un complément d'information : envoyez-le pour que l'étude reprenne."}
            {accountStatus === "not-ambassador" &&
              !applicationStatus &&
              " Déposez votre candidature depuis la page « Programme Ambassadeurs » : votre matricule, votre carte et votre QR code personnels seront créés à sa validation."}
          </>
        }
        action={
          <div className="flex flex-wrap justify-center gap-2">
            {complement && (
              <Button variant="secondary" onClick={() => setComplementOpen(true)} icon={<Send className="h-4 w-4" />}>
                Envoyer le complément
              </Button>
            )}
            {accountStatus === "error" && (
              <Button variant="outline" onClick={onRetry} icon={<RefreshCw className="h-4 w-4" />}>
                Réessayer
              </Button>
            )}
            {onNavigateToPublic && (
              <Button variant={complement ? "outline" : "secondary"} onClick={onNavigateToPublic}>
                Programme Ambassadeurs
              </Button>
            )}
          </div>
        }
      />
      <AmbassadorComplementModal
        open={complementOpen}
        onClose={() => setComplementOpen(false)}
        onSent={(message) => {
          setComplementOpen(false);
          setSent(message);
          onRetry();
        }}
        onStale={onRetry}
      />
    </Card>
  );
};
