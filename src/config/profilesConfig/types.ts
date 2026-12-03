/** Profils métier : formes des données. */
import { ProfileType } from "@/services/api/contracts";

export interface SubscriptionPlanDefinition {
  id: string;
  name: string;
  badge?: string;
  priceMonthlyFCFA: number;
  priceYearlyFCFA: number;
  popular?: boolean;
  trialDays: number;
  description: string;
  features: string[];
}

export interface ProfileMetadata {
  id: ProfileType;
  title: string;
  subtitle: string;
  emoji: string;
  badgeColor: string;
  requiresSubscription: boolean;
  description: string;
  targetAudience: string;
  coreFeatures: string[];
  subscriptionPlans: SubscriptionPlanDefinition[];
}

export interface UpcomingProfileDefinition {
  id: string;
  title: string;
  emoji: string;
  category: string;
  description: string;
}
