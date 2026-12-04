/**
 * Service fermé par l'administration (Admin → Pilotage du site).
 * Visiteur : page d'information propre. Administrateur : simple bandeau (il voit la page pour la vérifier).
 */
import React from "react";
import { ArrowLeft, EyeOff, MessageCircle, PauseCircle } from "lucide-react";
import { Button, Container } from "@/shared/ui";
import { SatLogoMark } from "@/shared/layouts/public/SatLogo";

export const ServiceClosedPage: React.FC<{
  onNavigateHome: () => void;
  onContact: () => void;
  adminPreview?: boolean;
  /** Message choisi dans Paramètres → Pages des services (vide = texte par défaut) */
  message?: string;
}> = ({ onNavigateHome, onContact, adminPreview, message }) => {
  if (adminPreview) {
    return (
      <div role="status" className="border-b border-gold-500/50 bg-gold-100">
        <Container className="flex items-center gap-2.5 py-2.5 text-[13.5px] font-semibold text-navy-900">
          <EyeOff className="h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
          Service désactivé : les visiteurs voient une page « momentanément indisponible ». Réactivez-le dans Pilotage
          du site.
        </Container>
      </div>
    );
  }
  return (
    <Container className="flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <SatLogoMark className="h-16 w-auto" />
      <span className="mt-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-gold-50 text-gold-700">
        <PauseCircle className="h-8 w-8" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-[22px] font-extrabold text-navy-900 sm:text-[26px]">
        Service momentanément indisponible
      </h1>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-600">
        {message?.trim() ||
          "Ce service est en cours d'amélioration et rouvrira très bientôt. Notre équipe reste joignable pour toute demande."}
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button size="lg" icon={<ArrowLeft className="h-5 w-5" />} onClick={onNavigateHome}>
          Retour à l'accueil
        </Button>
        <Button variant="outline" size="lg" icon={<MessageCircle className="h-5 w-5" />} onClick={onContact}>
          Nous contacter
        </Button>
      </div>
    </Container>
  );
};
