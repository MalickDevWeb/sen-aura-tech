/**
 * « Voir comme » : consultation de l'espace d'un utilisateur par l'admin, en lecture seule.
 *
 * La consultation vit dans le cookie httpOnly `sat_consultation` posé par le serveur (15 min, prioritaire sur le
 * `sat_session` de l'admin, qui reste intact). Le navigateur ne garde aucun jeton de côté :
 * - démarrer = `POST /api/admin/view-as/:userId`, puis état relu par `GET /api/auth/session` ;
 * - terminer = `POST /api/admin/view-as/stop` (efface `sat_consultation`), puis état relu de la même façon.
 */
import type { UserRole, ProfileType, SessionDTO } from "@/services/api/contract/types";
import { eventBus, EVENTS } from "../event-bus";
import { adminApi } from "@/services/api/endpoints/admin";
import { authApi } from "@/services/api/endpoints/auth";
import { VIEW_AS_EVENTS, writeStoredViewAs, type AdminReturnPoint } from "../view-as";
import { SessionStore } from "./session-store";

/** Durée d'une consultation si le serveur n'en donne pas la fin (contrat : 15 min). */
const VIEW_AS_FALLBACK_MS = 15 * 60 * 1000;

export abstract class ViewAsStore extends SessionStore {
  /** Ouvre l'espace réel de `userId` en lecture seule (15 min, journalisé côté serveur). */
  async startViewAs(userId: string, from?: { tab?: string }): Promise<{ ok: boolean; error?: string }> {
    if (this.viewAs) await this.stopViewAs();
    if (!this.isLoggedIn || this.accountRole !== "ADMIN")
      return { ok: false, error: "Réservé aux administrateurs connectés." };
    const returnTo: AdminReturnPoint = { tab: from?.tab, scrollY: typeof window !== "undefined" ? window.scrollY : 0 };
    const started = await adminApi.startViewAs(userId);
    if (!started.ok || !started.data?.account) return { ok: false, error: started.error || "Consultation impossible." };
    // État relu chez le serveur : c'est son cookie `sat_consultation` qui fait foi.
    const session = await authApi.restoreSession();
    if (!session.ok || !session.data?.readOnly) {
      await adminApi.stopViewAs().catch(() => null); // ne pas laisser une consultation ouverte et invisible
      return { ok: false, error: session.error || "Consultation impossible." };
    }
    await this.enterViewAs(session.data, new Date().toISOString(), returnTo);
    return { ok: true };
  }

  /** Lu une seule fois par l'espace admin au retour d'une consultation (onglet + défilement). */
  takeAdminReturn(): AdminReturnPoint | null {
    const point = this.adminReturn;
    this.adminReturn = null;
    return point;
  }

  protected async enterViewAs(session: SessionDTO, startedAt: string, returnTo?: AdminReturnPoint): Promise<void> {
    this.viewAsReturn = returnTo ?? null;
    this.adminReturn = null;
    this.sessionEpoch++;
    // Seul le panier local de l'admin est mis de côté (le serveur ne le connaît pas) ; tout le reste sera relu.
    if (!this.viewAs && !this.adminAside && this.isLoggedIn) this.adminAside = { cart: this.cart };
    this.clearAccountData();
    this.readOnlySession = true;
    await this.applyFromAccount(session.account);
    const role = (session.activeProfile || session.account.role) as UserRole;
    this.currentUser = { ...this.currentUser, role, activeProfile: role as ProfileType };
    const expiresAt = session.expiresAt || new Date(Date.now() + VIEW_AS_FALLBACK_MS).toISOString();
    this.viewAs = {
      targetId: session.account.id,
      targetName: session.account.fullName,
      targetRole: role,
      expiresAt,
      startedAt,
    };
    writeStoredViewAs({ targetId: session.account.id, startedAt, expiresAt, returnTo });
    if (this.viewAsTimer) clearTimeout(this.viewAsTimer);
    const ms = Math.max(0, Date.parse(expiresAt) - Date.now());
    this.viewAsTimer = setTimeout(() => void this.stopViewAs(), Math.min(ms, 2_147_000_000));
    eventBus.publish(VIEW_AS_EVENTS.CHANGED, this.viewAs);
    eventBus.publish(EVENTS.ROLE_CHANGED, role);
    eventBus.publish("PROFILE_SWITCHED", role);
  }

  /** Quitte la consultation : le serveur efface `sat_consultation`, puis la session admin est relue. */
  async stopViewAs(): Promise<boolean> {
    if (!this.viewAs) return false;
    if (this.viewAsTimer) clearTimeout(this.viewAsTimer);
    this.viewAsTimer = null;
    // Journalise la fin et efface le cookie de consultation (déjà expiré : le serveur répond 400, sans effet).
    await adminApi.stopViewAs().catch(() => null);
    writeStoredViewAs(null);
    this.sessionEpoch++;
    const aside = this.adminAside;
    this.adminAside = null;
    this.adminReturn = this.viewAsReturn;
    this.viewAsReturn = null;
    this.viewAs = null;
    this.readOnlySession = false;
    this.isLoggedIn = false;
    this.clearAccountData();
    eventBus.publish(VIEW_AS_EVENTS.CHANGED, null);

    // Session admin relue dans son cookie `sat_session` (jamais gardée de côté par le navigateur).
    if (!(await this.reloadSession())) {
      this.logout();
      return true;
    }
    if (!this.viewAs && aside) this.cart = aside.cart;
    eventBus.publish(EVENTS.ROLE_CHANGED, this.currentUser.role);
    return true;
  }
}
