/** Multi-profils et abonnements : changement d'espace, demande d'activation, statut pro. */
import type { UserRole, ProfileType, ProfileSubscriptionDTO, UserProfileDataDTO } from "@/services/api/contract/types";
import type { ProfileSubscriptionRowDTO } from "@/services/api/contracts";
import { eventBus, EVENTS } from "../event-bus";
import { PROFILES_METADATA, buildDefaultUserProfiles } from "@/config/profilesConfig";
import { profilesApi, toUserProfile } from "@/services/api/endpoints/profiles";
import { READ_ONLY_MESSAGE } from "../view-as";
import { ViewAsStore } from "./view-as-store";

export abstract class ProfilesStore extends ViewAsStore {
  async switchProfile(profileType: ProfileType): Promise<boolean> {
    if (this.blockIfReadOnly()) return false;
    // Le serveur remplace son cookie de session (profil actif) : la session rechargée garde ce profil.
    let target: string = profileType;
    let fresh: UserProfileDataDTO | null = null;
    if (profileType !== "CLIENT" && profileType !== this.baseRole()) {
      const list = await profilesApi.list();
      if (!list.ok) return false;
      const serverProfile = (list.data?.profiles || []).find((profile) => profile.profile_type === profileType);
      const hasActiveSubscription = serverProfile?.subscriptions?.some(
        (sub) => sub.status === "ACTIVE" || sub.status === "TRIAL",
      );
      // Un ambassadeur n'a pas d'abonnement à renouveler : sa validation (ou sa suspension) suffit, comme côté serveur.
      const subscriptionOk = hasActiveSubscription || profileType === "AMBASSADOR";
      if (!serverProfile || serverProfile.status !== "ACTIVE" || !subscriptionOk) return false;
      target = serverProfile.id;
      // Profil ouvert depuis la connexion (ex. ambassadeur validé par l'admin) : la copie locale suit le serveur
      fresh = toUserProfile(serverProfile, { fullName: this.currentUser.fullName, region: this.currentUser.region });
    }
    this.currentUser.profiles ??= buildDefaultUserProfiles(this.currentUser);
    if (fresh) this.currentUser.profiles = { ...this.currentUser.profiles, [profileType]: fresh };
    if (
      profileType !== "CLIENT" &&
      profileType !== "ADMIN" &&
      profileType !== this.baseRole() &&
      !this.isProfileActive(profileType)
    ) {
      return false;
    }

    const switched = await profilesApi.switchTo(target);
    if (!switched.ok) return false;

    // If profile exists and is active, switch to it
    this.currentUser = {
      ...this.currentUser,
      role: profileType as UserRole,
      activeProfile: profileType,
    };
    this.isLoggedIn = true;

    eventBus.publish(EVENTS.ROLE_CHANGED, profileType);
    eventBus.publish("PROFILE_SWITCHED", profileType);
    return true;
  }

  async activateProfile(
    profileType: ProfileType,
    profileInfo: {
      displayName?: string;
      companyOrBoutiqueName?: string;
      academyName?: string;
      professionOrCategory?: string;
      bioOrDescription?: string;
      region?: string;
      address?: string;
    },
    subscriptionDetails: {
      planId: string;
      planName: string;
      billingCycle: "MONTHLY" | "YEARLY" | "LIFETIME" | "FREE";
      priceFCFA: number;
      paymentMethod?: "WAVE" | "ORANGE_MONEY" | "FREE_MONEY" | "CARD" | "FREE";
      isTrial?: boolean;
    },
  ): Promise<ProfileSubscriptionRowDTO | null> {
    if (this.readOnlySession) {
      this.blockIfReadOnly();
      throw new Error(READ_ONLY_MESSAGE);
    }
    if (!this.currentUser.profiles) {
      this.currentUser.profiles = buildDefaultUserProfiles(this.currentUser);
    }

    const now = new Date();
    const meta = PROFILES_METADATA[profileType];
    const expiry = new Date(now);
    if (subscriptionDetails.billingCycle === "YEARLY") {
      expiry.setFullYear(expiry.getFullYear() + 1);
    } else {
      expiry.setMonth(expiry.getMonth() + 1);
    }

    const trialEnds = new Date(now);
    trialEnds.setDate(trialEnds.getDate() + 30);

    const newProfileData: UserProfileDataDTO = {
      type: profileType,
      active: true,
      title: meta?.title || profileType,
      displayName: profileInfo.displayName || this.currentUser.fullName,
      companyOrBoutiqueName: profileInfo.companyOrBoutiqueName,
      academyName: profileInfo.academyName,
      professionOrCategory: profileInfo.professionOrCategory,
      bioOrDescription: profileInfo.bioOrDescription,
      region: profileInfo.region || this.currentUser.region,
      address: profileInfo.address,
      subscription: {
        profileType: profileType,
        planId: subscriptionDetails.planId,
        planName: subscriptionDetails.planName,
        billingCycle: subscriptionDetails.billingCycle,
        priceFCFA: subscriptionDetails.priceFCFA,
        status: subscriptionDetails.isTrial ? "TRIAL" : "ACTIVE",
        trialEndsAt: subscriptionDetails.isTrial ? trialEnds.toISOString() : undefined,
        expiresAt: expiry.toISOString(),
        features: meta?.coreFeatures || [],
        paymentMethod: subscriptionDetails.paymentMethod || "WAVE",
        activatedAt: now.toISOString(),
      },
      createdAt: now.toISOString(),
    };

    const response = await profilesApi.requestActivation({
      profile: {
        id: `profile-${this.currentUser.id}-${profileType}`,
        profileType: profileType as "VENDEUR" | "PROFESSIONAL" | "FORMATEUR" | "AMBASSADOR",
        status: "PENDING",
        displayName: newProfileData.displayName,
        companyOrBoutiqueName: newProfileData.companyOrBoutiqueName,
        academyName: newProfileData.academyName,
        professionOrCategory: newProfileData.professionOrCategory,
        bioOrDescription: newProfileData.bioOrDescription,
        region: newProfileData.region,
        address: newProfileData.address,
      },
      subscription: {
        ...newProfileData.subscription,
        status: "PENDING_PAYMENT",
      },
    });
    if (!response.ok) {
      // Le statut (ex. 422 essai indisponible) reste lisible par l'écran.
      throw Object.assign(new Error(response.error || "Impossible d'enregistrer la demande d'abonnement."), {
        status: response.status,
      });
    }

    const updatedProfiles = {
      ...this.currentUser.profiles,
      [profileType]: {
        ...newProfileData,
        active: false,
        subscription: { ...newProfileData.subscription, status: "PENDING_PAYMENT" as const },
      },
    };

    this.currentUser = {
      ...this.currentUser,
      profiles: updatedProfiles,
    };

    eventBus.publish("PROFILE_REQUESTED", { profileType, profile: updatedProfiles[profileType] });
    // Abonnement créé par le serveur (son identifiant sert de référence au paiement SUBSCRIPTION).
    return response.data?.subscription ?? null;
  }

  isProfileActive(profileType: ProfileType): boolean {
    if (profileType === "CLIENT" || profileType === "ADMIN") return true;
    if (!this.currentUser.profiles) return false;
    const profile = this.currentUser.profiles[profileType];
    return !!profile && profile.active;
  }

  getProfileSubscription(profileType: ProfileType): ProfileSubscriptionDTO | null {
    if (!this.currentUser.profiles) return null;
    return this.currentUser.profiles[profileType]?.subscription || null;
  }

  activateProFreeTrial() {
    const expDate = new Date();
    expDate.setDate(expDate.getDate() + 30);
    this.currentUser = {
      ...this.currentUser,
      proStatus: "ESSAI_GRATUIT",
      proApproved: true,
      proFreeTrialActive: true,
      trialExpiresAt: expDate.toISOString(),
    };
    eventBus.publish(EVENTS.ROLE_CHANGED, this.currentUser.role);
  }

  validateProAccount(_userId?: string) {
    this.currentUser = {
      ...this.currentUser,
      proStatus: "ACTIF_ABONNE",
      proApproved: true,
    };
    eventBus.publish(EVENTS.ROLE_CHANGED, this.currentUser.role);
    eventBus.publish("USER_STATUS_CHANGED", { status: "ACTIVE", userId: _userId });
  }

  setProAccountStatus(status: "ACTIVE" | "PENDING", _userId?: string) {
    if (status === "ACTIVE") {
      this.currentUser = {
        ...this.currentUser,
        proStatus: "ACTIF_ABONNE",
        proApproved: true,
      };
    } else {
      this.currentUser = {
        ...this.currentUser,
        proStatus: "EN_ATTENTE",
        proApproved: false,
        proFreeTrialActive: false,
      };
    }
    eventBus.publish(EVENTS.ROLE_CHANGED, this.currentUser.role);
    eventBus.publish("USER_STATUS_CHANGED", { status, userId: _userId });
  }

  /** Change d'espace ; renvoie false si le profil n'est pas accessible (ex. client pas encore ambassadeur). */
  switchRole(role: UserRole): Promise<boolean> {
    return this.switchProfile(role as ProfileType);
  }
}
