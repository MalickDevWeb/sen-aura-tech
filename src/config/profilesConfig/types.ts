/** Profils métier : formes des données. */
import { ProfileType } from "@/services/api/contracts";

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
}

export interface UpcomingProfileDefinition {
  id: string;
  title: string;
  emoji: string;
  category: string;
  description: string;
}
