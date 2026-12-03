// Profils métier (pro, vendeur, formateur…) : point d'entrée, contenus rangés dans ./profilesConfig/
export type { SubscriptionPlanDefinition, ProfileMetadata, UpcomingProfileDefinition } from "./profilesConfig/types";
export { UPCOMING_PROFILES_CATALOG } from "./profilesConfig/upcoming";
export { PROFILES_METADATA } from "./profilesConfig/metadata";
export { buildDefaultUserProfiles } from "./profilesConfig/defaults";
