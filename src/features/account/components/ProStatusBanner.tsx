/**
 * État d'un profil professionnel non encore actif (en attente de validation ou expiré) :
 * explication, formules d'abonnement réelles et contact de l'équipe pour l'activation.
 */
import React from "react";
import { getSession, sessionActions } from "@/shared/shell";
import { Clock, ShieldAlert, User, MessageCircle } from "lucide-react";
import { ProfileType, UserRole } from "@/services/api/contracts";
import { getActiveSystemConfig } from "@/config/system-config";
import { whatsappLink } from "@/services/notifications";
import { Badge, Button, Card, buttonClass } from "@/shared/ui";
import { ProfileSubscriptionCard } from "@/shared/components/workspace/ProfileSubscriptionCard";

interface ProStatusBannerProps {
  role: UserRole;
  proBannerState: "pending" | "expired" | "active";
  roleTitle: string;
  /** Conservé pour compatibilité avec DashboardPage */
  setConfirmConfig?: (config: any) => void;
}

export const ProStatusBanner: React.FC<ProStatusBannerProps> = ({ role, proBannerState, roleTitle }) => {
  if (role === "CLIENT" || role === "ADMIN" || role === "AMBASSADOR" || proBannerState === "active") return null;

  const expired = proBannerState === "expired";
  const u = getSession().user;
  const whatsapp = getActiveSystemConfig().contacts?.whatsapp || "";
  const message = expired
    ? `Bonjour SEN AURA TECH, je souhaite renouveler mon abonnement ${roleTitle} (${u.fullName || ""} — ${u.phone || ""}).`
    : `Bonjour SEN AURA TECH, je souhaite faire valider mon compte ${roleTitle} (${u.fullName || ""} — ${u.phone || ""}).`;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Card padding="lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${expired ? "bg-danger-500/10 text-danger-500" : "bg-gold-100 text-gold-700"}`}
          >
            {expired ? <ShieldAlert className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[20px] font-extrabold text-navy-900 sm:text-[22px]">
                {expired ? "Votre accès a expiré" : `Compte ${roleTitle || role} en attente de validation`}
              </h2>
              {expired ? <Badge tone="danger">Expiré</Badge> : <Badge tone="warning">En attente</Badge>}
            </div>
            <p className="mt-1 text-[14px] text-ink-600">
              {expired
                ? `Votre ${u.proStatus === "ESSAI_GRATUIT" ? "essai gratuit" : "abonnement"} est terminé. Renouvelez votre formule pour continuer à recevoir des demandes et rester visible des clients.`
                : "Votre demande est enregistrée. L'équipe SEN AURA TECH vérifie chaque profil professionnel avant l'ouverture de l'espace ; vous serez prévenu par WhatsApp et par e-mail dès la validation."}
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              {whatsapp && (
                <a
                  href={whatsappLink(whatsapp, message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass("primary", "sm")}
                >
                  <MessageCircle className="h-4 w-4" />
                  {expired ? "Renouveler avec l'équipe" : "Contacter l'équipe"}
                </a>
              )}
              <Button
                size="sm"
                variant="outline"
                icon={<User className="h-4 w-4" />}
                onClick={() => sessionActions.switchRole("CLIENT")}
              >
                Aller à mon espace Client
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <ProfileSubscriptionCard profileType={role as ProfileType} />
    </div>
  );
};
