/** Profils métier par défaut d'un nouvel utilisateur. */
import { ProfileType, UserProfileDataDTO, UserDTO } from "@/services/api/contracts";
import { PROFILES_METADATA } from "./metadata";

/**
 * Creates default initial user profile data structure
 */
export function buildDefaultUserProfiles(user: Partial<UserDTO>): Record<string, UserProfileDataDTO> {
  const now = new Date().toISOString();

  const clientProfile: UserProfileDataDTO = {
    type: "CLIENT",
    active: true,
    title: "Espace Client",
    displayName: user.fullName || "Client",
    subscription: {
      profileType: "CLIENT",
      planId: "free",
      planName: "Client Gratuit",
      billingCycle: "FREE",
      priceFCFA: 0,
      status: "ACTIVE",
      features: PROFILES_METADATA.CLIENT.coreFeatures,
      activatedAt: now,
    },
    createdAt: now,
  };

  const initialProfiles: Record<string, UserProfileDataDTO> = {
    CLIENT: clientProfile,
  };

  // If user already had a specific role during registration (e.g. VENDEUR, PROFESSIONAL, FORMATEUR)
  if (user.role && user.role !== "CLIENT" && user.role !== "ADMIN") {
    const meta = PROFILES_METADATA[user.role as ProfileType];
    if (meta) {
      // Valeur d'attente locale : la formule réelle (et son prix) vient du serveur (GET /api/profiles).
      const trialEnds = new Date();
      trialEnds.setDate(trialEnds.getDate() + 30);

      initialProfiles[user.role] = {
        type: user.role as ProfileType,
        active: user.proApproved === true && (user.proStatus === "ACTIF_ABONNE" || user.proStatus === "ESSAI_GRATUIT"),
        title: meta.title,
        displayName: user.fullName,
        professionOrCategory: user.role === "PROFESSIONAL" ? "Informatique & Solutions" : undefined,
        companyOrBoutiqueName: user.role === "VENDEUR" ? `Boutique ${user.fullName}` : undefined,
        academyName: user.role === "FORMATEUR" ? `Academy ${user.fullName}` : undefined,
        region: user.region || "Dakar",
        subscription: {
          profileType: user.role as ProfileType,
          planId: "pending",
          planName: "En attente de validation",
          billingCycle: "MONTHLY",
          priceFCFA: 0,
          status: user.proStatus === "ACTIF_ABONNE" ? "ACTIVE" : "TRIAL",
          trialEndsAt: trialEnds.toISOString(),
          features: meta.coreFeatures,
          activatedAt: now,
        },
        createdAt: now,
      };
    }
  }

  if (user.role === "ADMIN") {
    initialProfiles["ADMIN"] = {
      type: "ADMIN",
      active: true,
      title: "SuperAdmin SEN AURA",
      subscription: {
        profileType: "ADMIN",
        planId: "admin_internal",
        planName: "SuperAdmin Interne",
        billingCycle: "FREE",
        priceFCFA: 0,
        status: "ACTIVE",
        features: ["Gestion intégrale plateforme"],
        activatedAt: now,
      },
      createdAt: now,
    };
  }

  return initialProfiles;
}
