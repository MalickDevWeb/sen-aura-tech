/** « Voir comme » : consultation de l'espace d'un utilisateur par l'admin (lecture seule, session admin mise de côté). */
import type { UserRole, ProfileType } from "@/services/api/contract/types";
import { eventBus, EVENTS } from "../event-bus";
import { adminApi } from "@/services/api/endpoints/admin";
import type { ViewAsSessionDTO } from "@/services/api/contract/domains/admin";
import { getAuthToken, setAuthToken } from "@/services/api/transport/token";
import { VIEW_AS_EVENTS, writeStoredViewAs, type AdminReturnPoint } from "../view-as";
import { SessionStore } from "./session-store";

export abstract class ViewAsStore extends SessionStore {
  /**
   * Ouvre l'espace réel de `userId` en lecture seule (jeton 15 min, journalisé côté serveur).
   * La session admin (jeton, utilisateur, données chargées) est mise de côté, jamais écrasée.
   */
  async startViewAs(userId: string, from?: { tab?: string }): Promise<{ ok: boolean; error?: string }> {
    if (this.viewAs) await this.stopViewAs();
    if (!this.isLoggedIn || this.accountRole !== "ADMIN")
      return { ok: false, error: "Réservé aux administrateurs connectés." };
    const returnTo: AdminReturnPoint = { tab: from?.tab, scrollY: typeof window !== "undefined" ? window.scrollY : 0 };
    const res = await adminApi.startViewAs(userId);
    if (!res.ok || !res.data?.token || !res.data.account)
      return { ok: false, error: res.error || "Consultation impossible." };
    await this.enterViewAs(res.data, new Date().toISOString(), returnTo);
    return { ok: true };
  }

  /** Lu une seule fois par l'espace admin au retour d'une consultation (onglet + défilement). */
  takeAdminReturn(): AdminReturnPoint | null {
    const point = this.adminReturn;
    this.adminReturn = null;
    return point;
  }

  protected async enterViewAs(
    session: ViewAsSessionDTO,
    startedAt: string,
    returnTo?: AdminReturnPoint,
  ): Promise<void> {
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
}
