/** Socle du store : session (connexion, restauration, déconnexion), jeton et données chargées. */
import type {
  UserDTO,
  QuoteRequestDTO,
  BookingDTO,
  CartItemDTO,
  OrderDTO,
  TicketDTO,
  UserRole,
  ProfileType,
  AccountDTO,
} from "@/services/api/contract/types";
import { eventBus, EVENTS } from "../event-bus";
import { buildDefaultUserProfiles } from "@/config/profilesConfig";
import { authApi } from "@/services/api/endpoints/auth";
import { profilesApi, toUserProfile } from "@/services/api/endpoints/profiles";
import { catalogApi } from "@/services/api/endpoints/catalog";
import type { ViewAsSessionDTO } from "@/services/api/contract/domains/admin";
import { decodeTokenPayload, getAuthToken, setAuthToken } from "@/services/api/transport/token";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { shopApi } from "@/services/api/endpoints/shop";
import {
  READ_ONLY_MESSAGE,
  VIEW_AS_EVENTS,
  readStoredViewAs,
  writeStoredViewAs,
  type AdminReturnPoint,
  type ViewAsState,
} from "../view-as";

/** Session admin mise de côté pendant une consultation (jamais écrasée). */
export interface AdminAside {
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
export abstract class SessionStore {
  isLoggedIn: boolean = false;
  /** Session « Voir comme » ouverte par un admin : consultation en lecture seule. */
  readOnlySession: boolean = false;
  /** Consultation « Voir comme » en cours (null sinon). */
  viewAs: ViewAsState | null = null;
  protected adminAside: AdminAside | null = null;
  protected viewAsReturn: AdminReturnPoint | null = null;
  /** Point de retour à consommer par l'espace admin après « Quitter ». */
  protected adminReturn: AdminReturnPoint | null = null;
  protected viewAsTimer: ReturnType<typeof setTimeout> | null = null;
  /** Incrémenté à chaque changement de session : les chargements lancés avant sont ignorés. */
  protected sessionEpoch = 0;
  /** Rôle principal du compte tel que connu du serveur. */
  protected accountRole: UserRole = "CLIENT";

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

  protected async initDatabaseSync() {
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
  protected async applyAccount(
    phone: string,
    fullName: string,
    role: UserRole,
    region: string,
    proStatus?: any,
    trialExpiresAt?: string,
    proApproved?: boolean,
    userId?: string,
    email?: string,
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
        [row.profile_type]: toUserProfile(row, {
          fullName: this.currentUser.fullName,
          region: this.currentUser.region,
        }),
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

  /** Ouvre une consultation « Voir comme » (implémentée par ViewAsStore). */
  protected abstract enterViewAs(
    session: ViewAsSessionDTO,
    startedAt: string,
    returnTo?: AdminReturnPoint,
  ): Promise<void>;

  /** Vrai pendant une consultation : publie le refus (bandeau) et empêche toute écriture locale. */
  blockIfReadOnly(): boolean {
    if (!this.readOnlySession) return false;
    eventBus.publish(VIEW_AS_EVENTS.BLOCKED, { message: READ_ONLY_MESSAGE });
    try {
      window.dispatchEvent(
        new CustomEvent("sat:read-only-blocked", { detail: { message: READ_ONLY_MESSAGE, source: "store" } }),
      );
    } catch {
      // hors navigateur
    }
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
      account.email,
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
    email?: string,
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
}
