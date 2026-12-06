import React from "react";
import { Headphones, Sparkles, ArrowRight, Users } from "lucide-react";
import { ModulePanel } from "@/shared/shell";
import { Button, Card } from "@/shared/ui";

interface OverviewSideCardsProps {
  setClientTab: (tab: string) => void;
  handleSwitchToAmbassador: () => void;
  onOpenActivationModal?: () => void;
}

/**
 * Colonne latérale de l'aperçu : candidatures en cours (panneaux prêtés par « ambassadors » et « partners », rien
 * s'il n'y en a pas), aide au support et passage au Profil Pro / ambassadeur.
 */
export const OverviewSideCards: React.FC<OverviewSideCardsProps> = ({
  setClientTab,
  handleSwitchToAmbassador,
  onOpenActivationModal,
}) => (
  <div className="min-w-0 space-y-5">
    <ModulePanel id="ambassadeurs.ma-candidature" />
    <ModulePanel id="partenaires.ma-candidature" />
    <Card>
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
        <Headphones className="h-5 w-5" />
      </span>
      <h3 className="mt-3 text-[16px] font-bold text-navy-900">Besoin d'aide ?</h3>
      <p className="mt-1 text-[13.5px] text-ink-600">
        Notre équipe vous répond rapidement pour vos devis, commandes et interventions.
      </p>
      <Button
        className="mt-4"
        size="sm"
        fullWidth
        iconRight={<ArrowRight className="h-4 w-4" />}
        onClick={() => setClientTab("messages")}
      >
        Contacter le support
      </Button>
    </Card>

    <div className="rounded-2xl bg-navy-900 p-5 shadow-card">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
        <Sparkles className="h-5 w-5" />
      </span>
      <h3 className="mt-3 text-[16px] font-bold text-on-strong">Passez au Profil Pro</h3>
      <p className="mt-1 text-[13.5px] text-navy-100">
        Prestataire, vendeur ou formateur : proposez vos services sur SEN AURA TECH avec le même compte.
      </p>
      <Button
        className="mt-4"
        variant="secondary"
        size="sm"
        fullWidth
        iconRight={<ArrowRight className="h-4 w-4" />}
        onClick={onOpenActivationModal}
        disabled={!onOpenActivationModal}
      >
        Activer
      </Button>
      <button
        type="button"
        onClick={handleSwitchToAmbassador}
        className="mt-3 flex w-full items-center justify-center gap-2 text-[13px] font-semibold text-gold-400 hover:text-gold-300"
      >
        <Users className="h-4 w-4" />
        Devenir ambassadeur
      </button>
    </div>
  </div>
);
