/**
 * « Mon abonnement » d'un profil pro (Prestataire, Vendeur, Formateur) — données du serveur (routes v1 abonnements) :
 * formule en cours, statut, échéance, bouton Renouveler (nouvel abonnement EN ATTENTE DE PAIEMENT), formules du
 * catalogue avec leurs prix serveur et, au besoin, l'historique.
 */
import React, { useState } from "react";
import { getSession } from "@/shared/shell";
import type { ProfileType } from "@/services/api/contracts";
import { PLAN_PROFILE_TYPES, type PlanProfileType } from "@/services/api/contract/domains/abonnements";
import { PROFILES_METADATA } from "@/config/profilesConfig";
import { getActiveSystemConfig } from "@/config/system-config";
import { whatsappLink } from "@/services/notifications";
import { Button, Card, Notice, buttonClass } from "@/shared/ui";
import { PlanCard, PlanGrid } from "./subscription/PlanCard";
import { CurrentSubscription } from "./subscription/CurrentSubscription";
import { RenewSubscriptionDialog } from "./subscription/RenewSubscriptionDialog";
import { SubscriptionHistory } from "./subscription/SubscriptionHistory";
import { isRenewable } from "./subscription/labels";
import { useProfileSubscriptions, useSubscriptionPlans } from "./subscription/useSubscriptions";

interface ProfileSubscriptionCardProps {
  profileType?: ProfileType;
  /** Affiche l'historique des abonnements du profil (onglet « Mon abonnement »). */
  showHistory?: boolean;
}

export const ProfileSubscriptionCard: React.FC<ProfileSubscriptionCardProps> = ({ profileType, showHistory }) => {
  const user = getSession().user;
  const type = profileType || (user.role as ProfileType) || "CLIENT";
  const meta = PROFILES_METADATA[type] || PROFILES_METADATA.CLIENT;
  const planType = (PLAN_PROFILE_TYPES as readonly string[]).includes(type) ? (type as PlanProfileType) : undefined;
  const paidProfile = !!planType && meta.requiresSubscription;
  const { plans, error: plansError } = useSubscriptionPlans(planType, paidProfile);
  const subs = useProfileSubscriptions(paidProfile ? planType : undefined);
  const [renewPlanId, setRenewPlanId] = useState<string | null>(null);
  const [renewed, setRenewed] = useState(false);
  const whatsapp = getActiveSystemConfig().contacts?.whatsapp || "";

  const { current, pending } = subs;
  const canRenew = !!current && !pending && isRenewable(current) && plans.length > 0;
  const openRenew = (planId = "") => {
    setRenewed(false);
    setRenewPlanId(planId);
  };

  const planAction = (planId: string, planName: string, popular?: boolean) => {
    if (current?.plan_id === planId && !canRenew) return null;
    if (canRenew)
      return (
        <Button size="sm" variant={popular ? "secondary" : "outline"} fullWidth onClick={() => openRenew(planId)}>
          {current?.plan_id === planId ? "Renouveler cette formule" : "Choisir cette formule"}
        </Button>
      );
    if (current || !whatsapp) return null;
    return (
      <a
        href={whatsappLink(
          whatsapp,
          `Bonjour SEN AURA TECH, je souhaite souscrire à la formule « ${planName} » pour mon profil ${meta.title} (${user.fullName || ""} — ${user.phone || ""}).`,
        )}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass(popular ? "secondary" : "outline", "sm", "w-full")}
      >
        Souscrire
      </a>
    );
  };

  return (
    <Card as="section" padding="lg" className="space-y-5">
      <CurrentSubscription
        title={`Mon abonnement ${meta.title}`}
        current={current}
        pending={pending}
        emptyText={
          !paidProfile
            ? meta.description
            : subs.loading
              ? "Chargement de votre abonnement…"
              : "Aucune formule souscrite pour ce profil."
        }
        onRenew={canRenew ? () => openRenew() : undefined}
      />
      {renewed && pending && (
        <Notice tone="success">
          Demande de renouvellement enregistrée. Elle reste en attente de paiement : réglez-la par Wave ou Orange Money
          pour prolonger votre abonnement.
        </Notice>
      )}
      {(subs.error || plansError) && <Notice tone="error">{subs.error || plansError}</Notice>}

      {paidProfile && plans.length > 0 && (
        <PlanGrid>
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              current={current?.plan_id === plan.id}
              action={planAction(plan.id, plan.name, plan.popular)}
            />
          ))}
        </PlanGrid>
      )}
      {paidProfile && showHistory && <SubscriptionHistory rows={subs.rows} />}
      {paidProfile && (
        <p className="text-[12.5px] text-ink-500">
          Prix fixés par SEN AURA TECH. Règlement par Wave, Orange Money ou carte ; l'abonnement est prolongé dès que le
          paiement est confirmé.
        </p>
      )}

      {current && renewPlanId !== null && (
        <RenewSubscriptionDialog
          open
          onClose={() => setRenewPlanId(null)}
          subscription={current}
          plans={plans}
          initialPlanId={renewPlanId || undefined}
          onRenewed={() => {
            setRenewed(true);
            void subs.reload();
          }}
        />
      )}
    </Card>
  );
};
