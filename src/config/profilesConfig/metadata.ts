/** Profils métier : descriptions et avantages (les formules et leurs prix sont servis par le serveur). */
import type { ProfileType } from "@/services/api/contracts";
import type { ProfileMetadata } from "./types";
import { CLIENT_METADATA, VENDEUR_METADATA } from "./metadata-client-vendor";
import { FORMATEUR_METADATA, PROFESSIONAL_METADATA } from "./metadata-pro-trainer";
import { ADMIN_METADATA, AMBASSADOR_METADATA } from "./metadata-network";

export const PROFILES_METADATA: Record<ProfileType, ProfileMetadata> = {
  CLIENT: CLIENT_METADATA,
  VENDEUR: VENDEUR_METADATA,
  PROFESSIONAL: PROFESSIONAL_METADATA,
  FORMATEUR: FORMATEUR_METADATA,
  AMBASSADOR: AMBASSADOR_METADATA,
  ADMIN: ADMIN_METADATA,
};
