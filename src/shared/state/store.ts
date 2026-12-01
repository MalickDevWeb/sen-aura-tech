import type { UserDTO, QuoteRequestDTO, BookingDTO, CartItemDTO, OrderDTO, TicketDTO, UserRole, ProfileType, ProfileSubscriptionDTO, UserProfileDataDTO, ProductDTO, AccountDTO } from "@/services/api/contract/types";
import { eventBus, EVENTS } from "./event-bus";
import { PROFILES_METADATA, buildDefaultUserProfiles } from "@/config/profilesConfig";
import { authApi } from "@/services/api/endpoints/auth";
import { profilesApi, toUserProfile } from "@/services/api/endpoints/profiles";
import { catalogApi } from "@/services/api/endpoints/catalog";
import { adminApi } from "@/services/api/endpoints/admin";
import type { ViewAsSessionDTO } from "@/services/api/contract/domains/admin";
import { decodeTokenPayload, getAuthToken, setAuthToken } from "@/services/api/transport/token";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { readAmbassadorReferrer } from "@/services/api/endpoints/ambassadors";
import { shopApi } from "@/services/api/endpoints/shop";

/** Consultation « Voir comme » en cours (affichée par le bandeau du DashboardLayout). */
export interface ViewAsState {
  targetId: string;
  targetName: string;
  targetRole: UserRole;
  /** ISO : fin de validité du jeton de consultation (15 min). */
  expiresAt: string;
  startedAt: string;
}

/** Événements publiés sur l'event-bus par la session « Voir comme ». */
export const VIEW_AS_EVENTS = {
  /** `ViewAsState | null` */
  CHANGED: "VIEW_AS_CHANGED",
  /** Écriture refusée en mode consultation : `{ message }` (aussi diffusé en `window` « sat:read-only-blocked »). */
  BLOCKED: "READ_ONLY_BLOCKED",
} as const;

export const READ_ONLY_MESSAGE = "Mode consultation : lecture seule, aucune modification n'est possible.";

/** Session admin mise de côté pendant une consultation (jamais écrasée). */
interface AdminAside {
  token: string | null;
  currentUser: UserDTO;
  accountRole: UserRole;
  quotes: QuoteRequestDTO[];
  bookings: BookingDTO[];
  orders: OrderDTO[];
  tickets: TicketDTO[];
  enrolledCourseIds: string[];
  cart: CartItemDTO[];
}

/** Consultation conservée pour l'onglet (survit au rechargement, jamais au-delà de 15 min). */
const VIEW_AS_STORAGE_KEY = "sat_view_as_v1";
/** Où l'admin se trouvait avant la consultation (onglet admin, défilement) : « Quitter » l'y ramène. */
export interface AdminReturnPoint {
  tab?: string;
  scrollY: number;
}

interface StoredViewAs {
  session: ViewAsSessionDTO;
  startedAt: string;
  returnTo?: AdminReturnPoint;
}

function readStoredViewAs(): StoredViewAs | null {
  try {
    const raw = typeof window !== "undefined" ? window.sessionStorage.getItem(VIEW_AS_STORAGE_KEY) : null;
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredViewAs;
    if (!parsed?.session?.token || Date.parse(parsed.session.expiresAt) <= Date.now()) {
      window.sessionStorage.removeItem(VIEW_AS_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredViewAs(value: StoredViewAs | null): void {
  try {
    if (typeof window === "undefined") return;
    if (value) window.sessionStorage.setItem(VIEW_AS_STORAGE_KEY, JSON.stringify(value));
    else window.sessionStorage.removeItem(VIEW_AS_STORAGE_KEY);
  } catch {
    // stockage indisponible : la consultation reste en mémoire jusqu'au rechargement
  }
}

class Store {
  isLoggedIn: boolean = false;
  /** Session « Voir comme » ouverte par un admin : consultation en lecture seule. */
  readOnlySession: boolean = false;
  /** Consultation « Voir comme » en cours (null sinon). */
  viewAs: ViewAsState | null = null;
  private adminAside: AdminAside | null = null;
  private viewAsReturn: AdminReturnPoint | null = null;
  /** Point de retour à consommer par l'espace admin après « Quitter ». */
  private adminReturn: AdminReturnPoint | null = null;
  private viewAsTimer: ReturnType<typeof setTimeout> | null = null;
  /** Incrémenté à chaque changement de session : les chargements lancés avant sont ignorés. */
  private sessionEpoch = 0;
  /** Rôle principal du compte tel que connu du serveur. */
  private accountRole: UserRole = "CLIENT";

  currentUser: UserDTO = {
    id: "guest",
    fullName: "Visiteur / Invité",
    email: "",
    phone: "",
    role: "CLIENT",
    activeProfile: "CLIENT",
    profiles: buildDefaultUserProfiles({ id: "guest", fullName: "Visiteur / Invité", role: "CLIENT" }),
    region: "Dakar",
    verified: false,
    createdAt: new Date().toISOString(),
  };

  quotes: QuoteRequestDTO[] = [];
  bookings: BookingDTO[] = [];
  orders: OrderDTO[] = [];
  cart: CartItemDTO[] = [];
  enrolledCourseIds: string[] = [];
  tickets: TicketDTO[] = [];
  private quoteDraft: Partial<QuoteRequestDTO> | null = null;
  products: any[] = [];
  courses: any[] = [];
  providers: any[] = [];

  constructor() {
    // Defer non-critical catalog hydration until after the first browser frame.
    if (typeof window === "undefined") return;

    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(() => void this.initDatabaseSync(), { timeout: 1500 });
    } else {
      setTimeout(() => void this.initDatabaseSync(), 0);
    }
  }

  private async initDatabaseSync() {
    const epoch = this.sessionEpoch;
    try {
      const isAdmin = decodeTokenPayload<{ role?: string }>(this.getAuthToken())?.role === "ADMIN";

      const [productsRes, coursesRes, providersRes, quotesRes, bookingsRes, ordersRes] = await Promise.all([
        catalogApi.listProducts(),
        catalogApi.listCourses(),
        catalogApi.listProviders(),
        // Lectures réservées à l'admin (domaines devis et boutique)
        isAdmin ? quotesApi.listAll() : null,
        isAdmin ? shopApi.adminListBookings() : null,
        isAdmin ? shopApi.adminListOrders() : null,
      ]);

      if (epoch !== this.sessionEpoch) return; // session changée entre-temps (ex. « Voir comme »)
      if (quotesRes?.data?.quotes?.length) this.quotes = quotesRes.data.quotes as unknown as QuoteRequestDTO[];
      if (bookingsRes?.data?.bookings?.length) this.bookings = bookingsRes.data.bookings as unknown as BookingDTO[];
      if (ordersRes?.data?.orders?.length) this.orders = ordersRes.data.orders as unknown as OrderDTO[];
      if (productsRes.data?.products?.length) this.products = productsRes.data.products;
      if (coursesRes.data?.courses?.length) this.courses = coursesRes.data.courses;
      if (providersRes.data?.providers?.length) this.providers = providersRes.data.providers;
    } catch {
      console.info("Chargement initial du catalogue indisponible.");
    }
  }

  /** Construit l'utilisateur courant et charge ses profils (connexion ou restauration de session). */
  private async applyAccount(
    phone: string,
    fullName: string,
    role: UserRole,
    region: string,
    proStatus?: any,
    trialExpiresAt?: string,
    proApproved?: boolean,
    userId?: string,
    email?: string
  ): Promise<UserDTO> {
    const isPro = role === "PROFESSIONAL" || role === "FORMATEUR" || role === "VENDEUR";
    const initialProStatus = proStatus || (isPro ? "EN_ATTENTE" : undefined);
    const initialApproved = proApproved !== undefined ? proApproved : !isPro;

    const safeName = fullName || "Utilisateur SEN AURA";
    const user: UserDTO = {
      id: userId || `user-${Date.now().toString().slice(-4)}`,
      fullName: safeName,
      // Jamais d'adresse inventée : vide tant que le compte n'en a pas.
      email: email || "",
      phone: !phone ? "" : phone.startsWith("+221") ? phone : `+221 ${phone}`,
      role: role || "CLIENT",
      activeProfile: (role as ProfileType) || "CLIENT",
      profiles: buildDefaultUserProfiles({ id: userId, fullName, role, region, proStatus, proApproved }),
      region: region || "Dakar",
      verified: true,
      proStatus: initialProStatus,
      proApproved: initialApproved,
      trialExpiresAt: trialExpiresAt,
      proFreeTrialActive: initialProStatus === "ESSAI_GRATUIT",
      createdAt: new Date().toISOString(),
    };
    this.currentUser = user;
    this.accountRole = role || "CLIENT";
    this.isLoggedIn = true;

    const profilesRes = await profilesApi.list();
    for (const row of profilesRes.data?.profiles || []) {
      this.currentUser.profiles = {
        ...(this.currentUser.profiles || {}),
        [row.profile_type]: toUserProfile(row, { fullName: this.currentUser.fullName, region: this.currentUser.region }),
      };
    }

    return user;
  }

  /**
   * Restaure la session après un rechargement : le serveur relit le cookie httpOnly
   * et renvoie le compte + le jeton (gardé ensuite en mémoire comme à la connexion).
   */
  async restoreSession(): Promise<boolean> {
    if (this.isLoggedIn) return true;
    const res = await authApi.restoreSession();
    if (!res.ok || !res.data?.account || !res.data.token) return false;
    const { account, activeProfile, readOnly } = res.data;
    await this.applyFromAccount(account);
    this.readOnlySession = !!readOnly;
    if (activeProfile) {
      this.currentUser = { ...this.currentUser, role: activeProfile as UserRole, activeProfile };
    }
    // Consultation « Voir comme » ouverte dans cet onglet avant le rechargement : on la reprend
    // (la session admin, restaurée ci-dessus depuis le cookie, est remise de côté).
    const stored = readStoredViewAs();
    if (stored && this.accountRole === "ADMIN" && stored.session.impersonatedBy === account.id) {
      await this.enterViewAs(stored.session, stored.startedAt, stored.returnTo);
      return true;
    }
    if (stored) writeStoredViewAs(null);
    void this.initDatabaseSync(); // recharge les données réservées (ex. admin)
    eventBus.publish(EVENTS.USER_LOGGED_IN, { userId: this.currentUser.id, restored: true });
    eventBus.publish("PROFILE_SWITCHED", this.currentUser.activeProfile || "CLIENT");
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* « Voir comme » : consultation de l'espace d'un utilisateur par l'admin */
  /* ------------------------------------------------------------------ */

  /** Vrai pendant une consultation : publie le refus (bandeau) et empêche toute écriture locale. */
  blockIfReadOnly(): boolean {
    if (!this.readOnlySession) return false;
    eventBus.publish(VIEW_AS_EVENTS.BLOCKED, { message: READ_ONLY_MESSAGE });
    try {
      window.dispatchEvent(new CustomEvent("sat:read-only-blocked", { detail: { message: READ_ONLY_MESSAGE, source: "store" } }));
    } catch {
      // hors navigateur
    }
    return true;
  }

  /**
   * Ouvre l'espace réel de `userId` en lecture seule (jeton 15 min, journalisé côté serveur).
   * La session admin (jeton, utilisateur, données chargées) est mise de côté, jamais écrasée.
   */
  async startViewAs(userId: string, from?: { tab?: string }): Promise<{ ok: boolean; error?: string }> {
    if (this.viewAs) await this.stopViewAs();
    if (!this.isLoggedIn || this.accountRole !== "ADMIN") return { ok: false, error: "Réservé aux administrateurs connectés." };
    const returnTo: AdminReturnPoint = { tab: from?.tab, scrollY: typeof window !== "undefined" ? window.scrollY : 0 };
    const res = await adminApi.startViewAs(userId);
    if (!res.ok || !res.data?.token || !res.data.account) return { ok: false, error: res.error || "Consultation impossible." };
    await this.enterViewAs(res.data, new Date().toISOString(), returnTo);
    return { ok: true };
  }

  /** Lu une seule fois par l'espace admin au retour d'une consultation (onglet + défilement). */
  takeAdminReturn(): AdminReturnPoint | null {
    const point = this.adminReturn;
    this.adminReturn = null;
    return point;
  }

  private async enterViewAs(session: ViewAsSessionDTO, startedAt: string, returnTo?: AdminReturnPoint): Promise<void> {
    this.viewAsReturn = returnTo ?? null;
    this.adminReturn = null;
    this.sessionEpoch++;
    this.adminAside = {
      token: this.getAuthToken(),
      currentUser: this.currentUser,
      accountRole: this.accountRole,
      quotes: this.quotes,
      bookings: this.bookings,
      orders: this.orders,
      tickets: this.tickets,
      enrolledCourseIds: this.enrolledCourseIds,
      cart: this.cart,
    };
    // Données de l'utilisateur consulté : rechargées par ses écrans, avec le jeton de consultation.
    this.quotes = [];
    this.bookings = [];
    this.orders = [];
    this.tickets = [];
    this.enrolledCourseIds = [];
    this.cart = [];
    this.setAuthToken(session.token);
    this.readOnlySession = true;
    await this.applyFromAccount(session.account);
    const role = (session.activeProfile || session.account.role) as UserRole;
    this.currentUser = { ...this.currentUser, role, activeProfile: role as ProfileType };
    this.viewAs = {
      targetId: session.account.id,
      targetName: session.account.fullName,
      targetRole: role,
      expiresAt: session.expiresAt,
      startedAt,
    };
    writeStoredViewAs({ session, startedAt, returnTo });
    if (this.viewAsTimer) clearTimeout(this.viewAsTimer);
    const ms = Math.max(0, Date.parse(session.expiresAt) - Date.now());
    this.viewAsTimer = setTimeout(() => void this.stopViewAs(), Math.min(ms, 2_147_000_000));
    eventBus.publish(VIEW_AS_EVENTS.CHANGED, this.viewAs);
    eventBus.publish(EVENTS.ROLE_CHANGED, role);
    eventBus.publish("PROFILE_SWITCHED", role);
  }

  /** Quitte la consultation et rend à l'admin sa session telle qu'il l'avait laissée. */
  async stopViewAs(): Promise<boolean> {
    if (!this.viewAs && !this.adminAside) return false;
    if (this.viewAsTimer) clearTimeout(this.viewAsTimer);
    this.viewAsTimer = null;
    // Journalise la fin (avec le jeton de consultation) ; renvoie un jeton admin si besoin.
    const stopped = await adminApi.stopViewAs().catch(() => null);
    writeStoredViewAs(null);
    this.sessionEpoch++;
    const aside = this.adminAside;
    this.adminAside = null;
    this.adminReturn = this.viewAsReturn;
    this.viewAsReturn = null;
    this.viewAs = null;
    this.readOnlySession = false;

    if (aside) {
      this.setAuthToken(aside.token ?? stopped?.data?.token ?? null);
      this.currentUser = aside.currentUser;
      this.accountRole = aside.accountRole;
      this.quotes = aside.quotes;
      this.bookings = aside.bookings;
      this.orders = aside.orders;
      this.tickets = aside.tickets;
      this.enrolledCourseIds = aside.enrolledCourseIds;
      this.cart = aside.cart;
      this.isLoggedIn = true;
    } else if (stopped?.ok && stopped.data?.token && stopped.data.account) {
      this.setAuthToken(stopped.data.token);
      await this.applyFromAccount(stopped.data.account);
    } else {
      // Jeton de consultation expiré : la session admin est relue depuis le cookie.
      this.isLoggedIn = false;
      this.setAuthToken(null);
      const restored = await this.restoreSession();
      if (!restored) this.logout();
    }
    void this.initDatabaseSync();
    eventBus.publish(VIEW_AS_EVENTS.CHANGED, null);
    const role = this.currentUser.role;
    eventBus.publish(EVENTS.ROLE_CHANGED, role);
    eventBus.publish("PROFILE_SWITCHED", this.currentUser.activeProfile || role);
    return true;
  }

  /** Ouvre la session à partir du compte renvoyé par le serveur (le jeton est déjà en mémoire). */
  async applyFromAccount(account: AccountDTO): Promise<UserDTO> {
    return this.applyAccount(
      account.phone,
      account.fullName,
      account.role,
      account.region,
      account.proStatus,
      account.trialExpiresAt,
      account.proApproved,
      account.id,
      account.email
    );
  }

  async loginWithPhone(
    phone: string,
    fullName: string,
    role: UserRole,
    region: string,
    pin: string,
    proStatus?: any,
    trialExpiresAt?: string,
    proApproved?: boolean,
    userId?: string,
    email?: string
  ) {
    // Le jeton a déjà été reçu (authApi.verifyPin / authApi.register) : rien à synchroniser ici.
    // `pin` reste dans la signature pour les appelants existants ; il n'est ni stocké ni renvoyé.
    void pin;
    await this.applyAccount(phone, fullName, role, region, proStatus, trialExpiresAt, proApproved, userId, email);
    void this.initDatabaseSync();

    eventBus.publish(EVENTS.USER_LOGGED_IN, { userId: this.currentUser.id, restored: false });
    eventBus.publish(EVENTS.ROLE_CHANGED, role);
    eventBus.publish("PROFILE_SWITCHED", (role as ProfileType) || "CLIENT");
  }

  setAuthToken(token: string | null) {
    setAuthToken(token);
  }

  getAuthToken(): string | null {
    return getAuthToken();
  }

  logout() {
    // Efface aussi le cookie de session côté serveur
    void authApi.logout();
    this.sessionEpoch++;
    if (this.viewAsTimer) clearTimeout(this.viewAsTimer);
    this.viewAsTimer = null;
    writeStoredViewAs(null);
    const wasViewingAs = !!this.viewAs;
    this.viewAs = null;
    this.adminAside = null;
    if (wasViewingAs) eventBus.publish(VIEW_AS_EVENTS.CHANGED, null);
    this.isLoggedIn = false;
    this.readOnlySession = false;
    this.accountRole = "CLIENT";
    this.currentUser = {
      id: "guest",
      fullName: "Visiteur / Invité",
      email: "",
      phone: "",
      role: "CLIENT",
      activeProfile: "CLIENT",
      profiles: buildDefaultUserProfiles({ id: "guest", fullName: "Visiteur / Invité", role: "CLIENT" }),
      region: "Dakar",
      verified: false,
      createdAt: new Date().toISOString(),
    };
    this.setAuthToken(null);
    eventBus.publish(EVENTS.USER_LOGGED_OUT, null);
    eventBus.publish(EVENTS.ROLE_CHANGED, "CLIENT");
    eventBus.publish("PROFILE_SWITCHED", "CLIENT");
  }

  /** Rôle principal du compte (indépendant du profil actif). */
  baseRole(): UserRole {
    return this.accountRole;
  }

  isProFreeTrialActive(): boolean {
    if (!this.currentUser.trialExpiresAt) return false;
    return new Date(this.currentUser.trialExpiresAt).getTime() > Date.now();
  }

  // --- MULTI-PROFILE & SUBSCRIPTIONS MANAGEMENT ---
  async switchProfile(profileType: ProfileType): Promise<boolean> {
    if (this.blockIfReadOnly()) return false;
    // Le serveur émet un nouveau jeton (profil actif) : la session rechargée garde ce profil.
    let target: string = profileType;
    if (profileType !== "CLIENT" && profileType !== this.baseRole()) {
      const list = await profilesApi.list();
      if (!list.ok) return false;
      const serverProfile = (list.data?.profiles || []).find((profile) => profile.profile_type === profileType);
      const hasActiveSubscription = serverProfile?.subscriptions?.some((sub) => sub.status === "ACTIVE" || sub.status === "TRIAL");
      if (!serverProfile || serverProfile.status !== "ACTIVE" || !hasActiveSubscription) return false;
      target = serverProfile.id;
    }
    if (!this.currentUser.profiles) {
      this.currentUser.profiles = buildDefaultUserProfiles(this.currentUser);
    }
    if (profileType !== "CLIENT" && profileType !== "ADMIN" && profileType !== this.baseRole() && !this.isProfileActive(profileType)) {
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
    }
  ): Promise<boolean> {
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
          trialEndsAt: newProfileData.subscription.trialEndsAt,
          expiresAt: newProfileData.subscription.expiresAt,
          features: newProfileData.subscription.features,
        },
    });
    if (!response.ok) {
      throw new Error(response.error || "Impossible d'enregistrer la demande d'abonnement.");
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
    return true;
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

  // Devis & Projets
  saveQuoteDraft(draft: Partial<QuoteRequestDTO>) {
    this.quoteDraft = draft;
  }

  getQuoteDraft(): Partial<QuoteRequestDTO> | null {
    return this.quoteDraft;
  }

  clearQuoteDraft() {
    this.quoteDraft = null;
  }

  /**
   * Envoie une demande de devis (POST /api/quotes/submit). Ajoutée à la liste seulement si le serveur l'a
   * enregistrée (jamais de faux succès) ; renvoie l'erreur sinon.
   */
  async addQuote(quote: QuoteRequestDTO): Promise<{ ok: boolean; error?: string; quote?: QuoteRequestDTO }> {
    if (this.blockIfReadOnly()) return { ok: false, error: READ_ONLY_MESSAGE };
    const res = await quotesApi.submit({
      pole: quote.pole,
      serviceTitle: quote.serviceTitle,
      description: quote.description,
      options: quote.options || [],
      budgetFCFA: quote.budgetFCFA,
      timeframe: quote.timeframe,
      region: quote.region || quote.userRegion || "Dakar",
      userName: quote.userName,
      userPhone: quote.userPhone,
      userEmail: quote.userEmail,
      projectType: (quote as { projectType?: string }).projectType,
      referrerCode: readAmbassadorReferrer()?.code || undefined,
    });
    if (!res.ok || !res.data?.quote) return { ok: false, error: res.error || "Demande de devis non enregistrée." };
    const saved = res.data.quote as unknown as QuoteRequestDTO;
    this.quotes = [saved, ...this.quotes.filter((q) => q.id !== saved.id)];
    eventBus.publish(EVENTS.QUOTE_CREATED, saved);
    return { ok: true, quote: saved };
  }

  private replaceQuote(saved: QuoteRequestDTO) {
    this.quotes = this.quotes.some((q) => q.id === saved.id) ? this.quotes.map((q) => (q.id === saved.id ? saved : q)) : [saved, ...this.quotes];
    eventBus.publish(EVENTS.QUOTE_CREATED, saved);
  }

  /** Publie la proposition commerciale (admin, PUT /api/quotes/:id/proposal). */
  async publishQuoteProposal(
    id: string,
    proposal: {
      proposalAmountFCFA: number;
      items?: QuoteRequestDTO["items"];
      adminNotes?: string;
      validUntil?: string;
      assignedExpertName?: string;
      assignedExpertPhone?: string;
    }
  ): Promise<{ ok: boolean; error?: string; fieldErrors?: Record<string, string> }> {
    if (this.blockIfReadOnly()) return { ok: false, error: READ_ONLY_MESSAGE };
    const res = await quotesApi.publishProposal(id, proposal);
    if (!res.ok || !res.data?.quote) {
      return { ok: false, error: res.error || "Proposition non publiée.", fieldErrors: (res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors };
    }
    this.replaceQuote(res.data.quote as unknown as QuoteRequestDTO);
    return { ok: true };
  }

  /** Décision du client sur une proposition (PUT /api/quotes/:id/decision ; l'admin peut l'enregistrer pour lui). */
  async recordClientQuoteDecision(id: string, decision: "ACCEPTE" | "REFUSE", notes?: string): Promise<{ ok: boolean; error?: string }> {
    if (this.blockIfReadOnly()) return { ok: false, error: READ_ONLY_MESSAGE };
    const res = await quotesApi.decide(id, decision, notes);
    if (!res.ok || !res.data?.quote) return { ok: false, error: res.error || "Décision non enregistrée." };
    this.replaceQuote(res.data.quote as unknown as QuoteRequestDTO);
    return { ok: true };
  }

  async deleteQuote(id: string): Promise<{ ok: boolean; error?: string }> {
    if (this.blockIfReadOnly()) return { ok: false, error: READ_ONLY_MESSAGE };
    const res = await quotesApi.remove(id);
    if (!res.ok) return { ok: false, error: res.error || "Suppression refusée." };
    this.quotes = this.quotes.filter((q) => q.id !== id);
    return { ok: true };
  }

  // Panier & Commandes
  addToCart(product: ProductDTO, quantity = 1) {
    const existing = this.cart.find((item) => item.product.id === product.id);
    if (existing) {
      existing.quantity += quantity;
    } else {
      this.cart.push({ product, quantity });
    }
    eventBus.publish(EVENTS.PRODUCT_ADDED_TO_CART, { product, quantity });
  }

  removeFromCart(productId: string) {
    this.cart = this.cart.filter((item) => item.product.id !== productId);
    eventBus.publish(EVENTS.PRODUCT_ADDED_TO_CART, { productId });
  }

  clearCart() {
    this.cart = [];
    eventBus.publish(EVENTS.PRODUCT_ADDED_TO_CART, { cleared: true });
  }

  getCartTotalFCFA(): number {
    return this.cart.reduce((sum, item) => sum + item.product.priceFCFA * item.quantity, 0);
  }

  /** État local (liste « inscrit ») : alimenté par les lectures, donc permis en consultation. */
  enrollCourse(courseId: string) {
    if (!this.enrolledCourseIds.includes(courseId)) {
      this.enrolledCourseIds.push(courseId);
      eventBus.publish(EVENTS.COURSE_ENROLLED, courseId);
    }
  }

  createTicket(ticket: TicketDTO) {
    if (this.blockIfReadOnly()) return;
    this.tickets.unshift(ticket);
    eventBus.publish(EVENTS.TICKET_CREATED, ticket);
  }
}

export const store = new Store();
