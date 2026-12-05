/**
 * Socle du store : session (connexion, restauration, déconnexion) et données chargées.
 * Session « httpOnly pur » : elle vit dans les cookies httpOnly du serveur (`sat_session`, `sat_consultation`) ;
 * le navigateur ne voit, ne garde ni n'envoie aucun jeton. L'état vient de la connexion ou de `GET /api/auth/session`.
 */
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
  CourseDTO,
  ProductDTO,
  ProfessionalDTO,
  SessionDTO,
} from "@/services/api/contract/types";
import { eventBus, EVENTS } from "../../event-bus";
import { authApi } from "@/services/api/endpoints/auth";
import {
  VIEW_AS_EVENTS,
  readStoredViewAs,
  writeStoredViewAs,
  type AdminReturnPoint,
  type ViewAsState,
} from "../../view-as";
import type { AdminAside } from "./types";
import {
  buildAccountUser,
  createGuestUser,
  fetchInitialData,
  mergeServerProfiles,
  publishReadOnlyBlocked,
} from "./helpers";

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

  currentUser: UserDTO = createGuestUser();

  quotes: QuoteRequestDTO[] = [];
  bookings: BookingDTO[] = [];
  orders: OrderDTO[] = [];
  cart: CartItemDTO[] = [];
  enrolledCourseIds: string[] = [];
  tickets: TicketDTO[] = [];
  products: ProductDTO[] = [];
  courses: CourseDTO[] = [];
  providers: ProfessionalDTO[] = [];

  constructor() {
    // Defer non-critical catalog hydration until after the first browser frame.
    if (typeof window === "undefined") return;

    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(() => void this.initDatabaseSync(true), { timeout: 1500 });
    } else {
      setTimeout(() => void this.initDatabaseSync(true), 0);
    }
  }

  /** `withCatalog` : relire aussi le catalogue public (au démarrage seulement ; une session n'y change rien). */
  protected async initDatabaseSync(withCatalog = false) {
    const epoch = this.sessionEpoch;
    try {
      // Lectures réservées à l'admin : profil actif ADMIN hors consultation (le serveur contrôle de toute façon).
      const isAdmin = this.isLoggedIn && !this.readOnlySession && this.currentUser.role === "ADMIN";

      const [productsRes, coursesRes, providersRes, quotesRes, bookingsRes, ordersRes] = await fetchInitialData(
        isAdmin,
        withCatalog,
      );

      if (epoch !== this.sessionEpoch) return; // session changée entre-temps (ex. « Voir comme »)
      if (quotesRes?.data?.quotes?.length) this.quotes = quotesRes.data.quotes;
      if (bookingsRes?.data?.bookings?.length) this.bookings = bookingsRes.data.bookings;
      if (ordersRes?.data?.orders?.length) this.orders = ordersRes.data.orders;
      if (productsRes?.data?.products?.length) this.products = productsRes.data.products;
      if (coursesRes?.data?.courses?.length) this.courses = coursesRes.data.courses;
      if (providersRes?.data?.providers?.length) this.providers = providersRes.data.providers;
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
    const user = buildAccountUser(phone, fullName, role, region, proStatus, trialExpiresAt, proApproved, userId, email);
    this.currentUser = user;
    this.accountRole = role || "CLIENT";
    this.isLoggedIn = true;

    await mergeServerProfiles(() => this.currentUser);

    return user;
  }

  /** Copies locales propres au compte (rechargées par ses écrans) : vidées quand la session change de compte. */
  protected clearAccountData(): void {
    this.quotes = [];
    this.bookings = [];
    this.orders = [];
    this.tickets = [];
    this.enrolledCourseIds = [];
    this.cart = [];
  }

  /** Restaure la session après un rechargement : le serveur relit ses cookies httpOnly. */
  async restoreSession(): Promise<boolean> {
    if (this.isLoggedIn) return true;
    return this.reloadSession();
  }

  /**
   * Relit la session auprès du serveur (`GET /api/auth/session`) et l'applique : session du compte, ou consultation
   * « Voir comme » si le cookie `sat_consultation` est valable (les repères de l'onglet sont repris s'ils concernent
   * le même compte). Faux si aucune session n'est active.
   */
  protected async reloadSession(): Promise<boolean> {
    const res = await authApi.restoreSession();
    if (!res.ok || !res.data?.account) return false;
    const session = res.data;
    if (session.readOnly && session.impersonatedBy) {
      const stored = readStoredViewAs();
      const marks = stored?.targetId === session.account.id ? stored : null;
      await this.enterViewAs(session, marks?.startedAt ?? new Date().toISOString(), marks?.returnTo);
      return true;
    }
    writeStoredViewAs(null);
    this.readOnlySession = false;
    await this.applyFromAccount(session.account);
    if (session.activeProfile) {
      this.currentUser = {
        ...this.currentUser,
        role: session.activeProfile as UserRole,
        activeProfile: session.activeProfile,
      };
    }
    void this.initDatabaseSync(); // recharge les données réservées (ex. admin)
    eventBus.publish(EVENTS.USER_LOGGED_IN, { userId: this.currentUser.id, restored: true });
    eventBus.publish("PROFILE_SWITCHED", this.currentUser.activeProfile || "CLIENT");
    return true;
  }

  /** Affiche une consultation « Voir comme » relue par le serveur (implémentée par ViewAsStore). */
  protected abstract enterViewAs(session: SessionDTO, startedAt: string, returnTo?: AdminReturnPoint): Promise<void>;

  /** Vrai pendant une consultation : publie le refus (bandeau) et empêche toute écriture locale. */
  blockIfReadOnly(): boolean {
    if (!this.readOnlySession) return false;
    publishReadOnlyBlocked();
    return true;
  }

  /** Ouvre la session à partir du compte renvoyé par le serveur (connexion ou `GET /api/auth/session`). */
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
    // La session est déjà ouverte côté serveur (cookie httpOnly posé par authApi.verifyPin / authApi.register).
    // `pin` reste dans la signature pour les appelants existants ; il n'est ni stocké ni renvoyé.
    void pin;
    await this.applyAccount(phone, fullName, role, region, proStatus, trialExpiresAt, proApproved, userId, email);
    void this.initDatabaseSync();

    eventBus.publish(EVENTS.USER_LOGGED_IN, { userId: this.currentUser.id, restored: false });
    eventBus.publish(EVENTS.ROLE_CHANGED, role);
    eventBus.publish("PROFILE_SWITCHED", (role as ProfileType) || "CLIENT");
  }

  logout() {
    // Le serveur efface ses deux cookies (sat_session et sat_consultation)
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
    this.currentUser = createGuestUser();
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
