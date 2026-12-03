import React from "react";
import { Lock, LogIn } from "lucide-react";
import { Button, Card } from "@/shared/ui";

interface DisconnectedStateProps {
  onOpenAuthModal?: () => void;
  onNavigate?: (tab: string) => void;
}

/** Tableau de bord demandé sans session : invitation à se connecter. */
export const DisconnectedState: React.FC<DisconnectedStateProps> = ({ onOpenAuthModal, onNavigate }) => (
  <div className="flex min-h-[60vh] items-center justify-center bg-ink-50 px-4 py-16">
    <Card padding="lg" className="w-full max-w-md text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
        <Lock className="h-7 w-7" />
      </span>
      <h1 className="mt-4 text-[22px] font-extrabold text-navy-900">Vous êtes déconnecté</h1>
      <p className="mt-2 text-[14px] text-ink-600">
        Connectez-vous avec votre numéro de téléphone pour accéder à votre espace SEN AURA TECH.
      </p>
      <div className="mt-6 flex flex-col gap-2">
        <Button fullWidth icon={<LogIn className="h-4 w-4" />} onClick={onOpenAuthModal} disabled={!onOpenAuthModal}>
          Se connecter
        </Button>
        <Button fullWidth variant="ghost" onClick={() => onNavigate?.("home")}>
          Retour au site
        </Button>
      </div>
    </Card>
  </div>
);
