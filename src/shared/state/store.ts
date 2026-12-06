import type { QuoteRequestDTO, TicketDTO, ProductDTO } from "@/services/api/contract/types";
import { eventBus, EVENTS } from "./event-bus";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { accountApi } from "@/services/api/endpoints/account";
import type { AccountUpdateInput } from "@/services/api/contract/domains/identite-v1";
import { readAmbassadorReferrer } from "@/services/api/endpoints/ambassadors";
import { cartTotal, clampQuantity } from "@/domains/commerce";
import { READ_ONLY_MESSAGE } from "./view-as";
import { ProfilesStore } from "./store/profiles-store";
import { readSavedCart, restoreLines, saveCart, type SavedCartLine } from "./store/cart-storage";

// Réexportés pour les écrans qui importent depuis le store (API inchangée)
export { READ_ONLY_MESSAGE, VIEW_AS_EVENTS, type AdminReturnPoint, type ViewAsState } from "./view-as";

/**
 * Store de l'application, en couches : session (store/session-store) → « Voir comme » (store/view-as-store)
 * → profils et abonnements (store/profiles-store) → devis, panier, formations et tickets (ici).
 */
class Store extends ProfilesStore {
  private quoteDraft: Partial<QuoteRequestDTO> | null = null;
  /** Panier du dernier passage (store/cart-storage), rétabli dès que le catalogue (prix, stock) est chargé. */
  private savedCart: SavedCartLine[] | null = readSavedCart();

  protected override async initDatabaseSync(withCatalog = false) {
    await super.initDatabaseSync(withCatalog);
    if (withCatalog) this.restoreSavedCart();
  }

  /** Catalogue absent (serveur injoignable) : rien n'est perdu, les lignes restent gardées pour la prochaine fois. */
  private restoreSavedCart() {
    if (!this.savedCart?.length || !this.products.length) return;
    const restored = restoreLines(this.savedCart, this.products);
    this.savedCart = null;
    for (const item of restored) if (!this.cart.some((i) => i.product.id === item.product.id)) this.cart.push(item);
    this.persistCart();
    eventBus.publish(EVENTS.PRODUCT_ADDED_TO_CART, {});
  }

  /** Jamais pendant « Voir comme » : le panier de l'admin gardé dans le navigateur reste le sien. */
  private persistCart() {
    if (!this.readOnlySession) saveCart(this.cart, this.savedCart ?? []);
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
    const saved = res.data.quote;
    this.quotes = [saved, ...this.quotes.filter((q) => q.id !== saved.id)];
    eventBus.publish(EVENTS.QUOTE_CREATED, saved);
    return { ok: true, quote: saved };
  }

  private replaceQuote(saved: QuoteRequestDTO) {
    this.quotes = this.quotes.some((q) => q.id === saved.id)
      ? this.quotes.map((q) => (q.id === saved.id ? saved : q))
      : [saved, ...this.quotes];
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
    },
  ): Promise<{ ok: boolean; error?: string; fieldErrors?: Record<string, string> }> {
    if (this.blockIfReadOnly()) return { ok: false, error: READ_ONLY_MESSAGE };
    const res = await quotesApi.publishProposal(id, proposal);
    if (!res.ok || !res.data?.quote) {
      return {
        ok: false,
        error: res.error || "Proposition non publiée.",
        fieldErrors: (res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors,
      };
    }
    this.replaceQuote(res.data.quote);
    return { ok: true };
  }

  /** Décision du client sur une proposition (PUT /api/quotes/:id/decision ; l'admin peut l'enregistrer pour lui). */
  async recordClientQuoteDecision(
    id: string,
    decision: "ACCEPTE" | "REFUSE",
    notes?: string,
  ): Promise<{ ok: boolean; error?: string }> {
    if (this.blockIfReadOnly()) return { ok: false, error: READ_ONLY_MESSAGE };
    const res = await quotesApi.decide(id, decision, notes);
    if (!res.ok || !res.data?.quote) return { ok: false, error: res.error || "Décision non enregistrée." };
    this.replaceQuote(res.data.quote);
    return { ok: true };
  }

  async deleteQuote(id: string): Promise<{ ok: boolean; error?: string }> {
    if (this.blockIfReadOnly()) return { ok: false, error: READ_ONLY_MESSAGE };
    const res = await quotesApi.remove(id);
    if (!res.ok) return { ok: false, error: res.error || "Suppression refusée." };
    this.quotes = this.quotes.filter((q) => q.id !== id);
    return { ok: true };
  }

  /** « Mon compte » (PATCH /api/v1/identite/comptes/moi) : la session affichée reprend le compte enregistré. */
  async updateMyAccount(
    input: AccountUpdateInput,
  ): Promise<{ ok: boolean; error?: string; fieldErrors?: Record<string, string> }> {
    if (this.blockIfReadOnly()) return { ok: false, error: READ_ONLY_MESSAGE };
    const res = await accountApi.updateMe(input);
    if (!res.ok || !res.data?.user) {
      const fieldErrors = (res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors;
      return { ok: false, error: res.error || "Modifications non enregistrées.", fieldErrors };
    }
    const { fullName, email, region } = res.data.user;
    this.currentUser = { ...this.currentUser, fullName, email: email ?? "", region };
    eventBus.publish("SESSION_UPDATED", null);
    return { ok: true };
  }

  // Panier & Commandes
  addToCart(product: ProductDTO, quantity = 1) {
    // Règle du domaine Commerce : quantité bornée au stock connu (et à 99 par ligne)
    const stock = (product as { stock?: number | null }).stock;
    const existing = this.cart.find((item) => item.product.id === product.id);
    if (existing) {
      existing.quantity = clampQuantity(existing.quantity + quantity, stock);
    } else {
      const q = clampQuantity(quantity, stock);
      if (q < 1) return; // rupture de stock : rien n'est ajouté
      this.cart.push({ product, quantity: q });
    }
    this.persistCart();
    eventBus.publish(EVENTS.PRODUCT_ADDED_TO_CART, { product, quantity });
  }

  removeFromCart(productId: string) {
    this.cart = this.cart.filter((item) => item.product.id !== productId);
    this.savedCart = this.savedCart?.filter((line) => line.productId !== productId) ?? null;
    this.persistCart();
    eventBus.publish(EVENTS.PRODUCT_ADDED_TO_CART, { productId });
  }

  clearCart() {
    this.cart = [];
    this.savedCart = null;
    this.persistCart();
    eventBus.publish(EVENTS.PRODUCT_ADDED_TO_CART, { cleared: true });
  }

  getCartTotalFCFA(): number {
    return cartTotal(
      this.cart.map((item) => ({
        productId: item.product.id,
        name: item.product.name,
        unitPriceFCFA: item.product.priceFCFA,
        quantity: item.quantity,
      })),
    );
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
