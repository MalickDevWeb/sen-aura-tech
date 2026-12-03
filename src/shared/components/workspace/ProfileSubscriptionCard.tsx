/**
 * Abonnement d'un profil (Pro, Vendeur, Formateur) : formule actuelle + cartes des formules
 * avec leurs prix réels (config/profilesConfig.ts).
 */
import React from "react";
import { Check } from "lucide-react";
import { store } from "@/shared/state/store";
import { ProfileType } from "@/services/api/contracts";
import { PROFILES_METADATA, type SubscriptionPlanDefinition } from "@/config/profilesConfig";
import { getActiveSystemConfig } from "@/config/system-config";
import { getWhatsAppLink } from "@/services/notifications/whatsappHelper";
import { Badge, Button, Card, PriceDisplay, buttonClass, type BadgeTone } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";

const SUB_STATUS: Record<string, { tone: BadgeTone; label: string }> = {
  ACTIVE: { tone: "success", label: "Active" },
  TRIAL: { tone: "info", label: "Essai gratuit" },
  PENDING_PAYMENT: { tone: "warning", label: "En attente de validation" },
  EXPIRED: { tone: "danger", label: "Expirée" },
};

interface ProfileSubscriptionCardProps {
  profileType?: ProfileType;
  /** Choix d'une formule ; sans callback, le bouton ouvre WhatsApp vers l'équipe commerciale */
  onSelectPlan?: (plan: SubscriptionPlanDefinition) => void;
}

/** Carte d'une formule — réutilisée par ActivateProfileModal. */
export const PlanCard: React.FC<{
  plan: SubscriptionPlanDefinition;
  cycle?: "MONTHLY" | "YEARLY";
  selected?: boolean;
  current?: boolean;
  action?: React.ReactNode;
  onSelect?: () => void;
}> = ({ plan, cycle = "MONTHLY", selected, current, action, onSelect }) => {
  const price = cycle === "YEARLY" ? plan.priceYearlyFCFA : plan.priceMonthlyFCFA;
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-[15px] font-bold text-navy-900">{plan.name}</h4>
        {current ? (
          <Badge tone="success">Actuelle</Badge>
        ) : plan.popular ? (
          <Badge tone="gold">{plan.badge || "Populaire"}</Badge>
        ) : null}
      </div>
      <p className="mt-2">
        <PriceDisplay amountFcfa={price} className="text-[22px]" free="Gratuit" />
        {price > 0 && <span className="text-[13px] text-ink-500"> / {cycle === "YEARLY" ? "an" : "mois"}</span>}
      </p>
      {plan.trialDays > 0 && (
        <p className="text-[12.5px] font-semibold text-gold-700">{plan.trialDays} jours d'essai gratuit</p>
      )}
      <p className="mt-2 text-[13px] text-ink-600">{plan.description}</p>
      <ul className="mt-3 space-y-1.5 text-[13px] text-ink-700">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success-500" aria-hidden="true" />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      {action && <div className="mt-4">{action}</div>}
    </>
  );
  const tone = selected || current ? "border-navy-900 ring-1 ring-navy-900" : plan.popular ? "border-gold-500" : "";
  return onSelect ? (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={!!selected}
      className={`flex h-full flex-col rounded-2xl border border-ink-100 bg-white p-4 text-left shadow-card transition-shadow hover:shadow-raised ${tone}`}
    >
      {body}
    </button>
  ) : (
    <div className={`flex h-full flex-col rounded-2xl border border-ink-100 bg-white p-4 shadow-card ${tone}`}>
      {body}
    </div>
  );
};

export const ProfileSubscriptionCard: React.FC<ProfileSubscriptionCardProps> = ({ profileType, onSelectPlan }) => {
  const type = profileType || (store.currentUser.role as ProfileType) || "CLIENT";
  const meta = PROFILES_METADATA[type] || PROFILES_METADATA.CLIENT;
  const subscription = store.currentUser.profiles?.[type]?.subscription;
  const status = subscription?.status ? SUB_STATUS[subscription.status] : undefined;
  const whatsapp = getActiveSystemConfig().contacts?.whatsapp || "";

  return (
    <Card as="section" padding="lg">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-[17px] font-bold text-navy-900">Mon abonnement {meta.title}</h3>
          <p className="mt-1 text-[13.5px] text-ink-600">
            {subscription?.planName ? (
              <>
                Formule actuelle : <span className="font-semibold text-navy-900">{subscription.planName}</span>
                {subscription.status === "TRIAL" && subscription.trialEndsAt
                  ? ` · essai jusqu'au ${formatDate(subscription.trialEndsAt)}`
                  : ""}
                {subscription.status === "ACTIVE" && subscription.expiresAt
                  ? ` · renouvellement le ${formatDate(subscription.expiresAt)}`
                  : ""}
              </>
            ) : meta.requiresSubscription ? (
              "Aucune formule souscrite pour ce profil."
            ) : (
              meta.description
            )}
          </p>
        </div>
        {status && <Badge tone={status.tone}>{status.label}</Badge>}
      </div>

      {meta.subscriptionPlans.length > 0 && meta.requiresSubscription && (
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {meta.subscriptionPlans.map((plan) => {
            const current = subscription?.planId === plan.id;
            const action = current ? null : onSelectPlan ? (
              <Button
                size="sm"
                variant={plan.popular ? "secondary" : "outline"}
                fullWidth
                onClick={() => onSelectPlan(plan)}
              >
                Choisir cette formule
              </Button>
            ) : (
              whatsapp && (
                <a
                  href={getWhatsAppLink(
                    whatsapp,
                    `Bonjour SEN AURA TECH, je souhaite souscrire à la formule « ${plan.name} » pour mon profil ${meta.title} (${store.currentUser.fullName || ""} — ${store.currentUser.phone || ""}).`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass(plan.popular ? "secondary" : "outline", "sm", "w-full")}
                >
                  Souscrire
                </a>
              )
            );
            return <PlanCard key={plan.id} plan={plan} current={current} action={action} />;
          })}
        </div>
      )}
      {meta.requiresSubscription && (
        <p className="mt-4 text-[12.5px] text-ink-500">
          Règlement par Wave, Orange Money ou carte ; l'abonnement est activé après validation par l'équipe SEN AURA
          TECH.
        </p>
      )}
    </Card>
  );
};
