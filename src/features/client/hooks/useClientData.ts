/**
 * Données de l'espace client, chargées depuis l'API (devis : quotesApi.list, tickets : ticketsApi.list,
 * commandes / réservations : clientApi ; formations : useMyEnrollments de @/features/academy) — le serveur ne renvoie que les données
 * de l'utilisateur connecté : aucun filtre côté navigateur.
 *
 * Cache partagé au niveau du module : le tableau de bord (badges du menu) et les onglets lisent la même copie,
 * rechargée à l'ouverture de l'espace, sur « Actualiser » et après une création (devis, commande, réservation,
 * inscription, ticket) signalée par le bus d'événements.
 */
import { useEffect, useSyncExternalStore } from "react";
import { getSession, on, onAny } from "@/shared/shell";
import type { BookingDTO, QuoteRequestDTO } from "@/services/api/contract/types";
import type { ClientOrderDTO, ClientTicketDTO } from "@/services/api/contract/domains/workspace";
import { clientApi } from "@/services/api/endpoints/client";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { ticketsApi } from "@/services/api/endpoints/tickets";

export interface ClientDataState {
  /** Utilisateur auquel appartiennent ces données (null = rien de chargé). */
  userId: string | null;
  loaded: boolean;
  loading: boolean;
  /** Message si une partie des données n'a pas pu être chargée. */
  error: string;
  quotes: QuoteRequestDTO[];
  orders: ClientOrderDTO[];
  bookings: BookingDTO[];
  tickets: ClientTicketDTO[];
}

const EMPTY: ClientDataState = {
  userId: null,
  loaded: false,
  loading: false,
  error: "",
  quotes: [],
  orders: [],
  bookings: [],
  tickets: [],
};

let state: ClientDataState = EMPTY;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function setState(next: Partial<ClientDataState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => state;
const getServerSnapshot = () => EMPTY;

/** Recharge toutes les listes du client connecté. */
export function reloadClientData(): Promise<void> {
  const userId = getSession().isLoggedIn ? getSession().user?.id : null;
  if (!userId || userId === "guest") {
    if (state.userId) setState(EMPTY);
    return Promise.resolve();
  }
  if (inflight && state.userId === userId) return inflight;
  if (state.userId !== userId) state = { ...EMPTY, userId };
  setState({ loading: true });

  inflight = (async () => {
    const [quotes, orders, bookings, tickets] = await Promise.all([
      quotesApi.list(), // client : ses devis uniquement (domaine devis)
      clientApi.orders(),
      clientApi.bookings(),
      ticketsApi.list(), // client : ses tickets uniquement (domaine support)
    ]);
    // L'utilisateur a pu changer pendant le chargement (déconnexion, autre compte).
    if ((getSession().isLoggedIn ? getSession().user?.id : null) !== userId) return;
    const failed = [quotes, orders, bookings, tickets].filter((r) => !r.ok);
    const next: Partial<ClientDataState> = {
      loaded: true,
      loading: false,
      error: failed.length
        ? failed[0].error || "Certaines données n'ont pas pu être chargées. Réessayez dans un instant."
        : "",
    };
    if (quotes.ok) next.quotes = (quotes.data?.quotes ?? []) as unknown as QuoteRequestDTO[];
    if (orders.ok) next.orders = orders.data?.orders ?? [];
    if (bookings.ok) next.bookings = bookings.data?.bookings ?? [];
    if (tickets.ok) next.tickets = (tickets.data?.tickets ?? []) as unknown as ClientTicketDTO[];
    setState(next);
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

/** Met à jour localement une liste après une action confirmée par le serveur. */
export function patchClientData(patch: Partial<Pick<ClientDataState, "quotes" | "tickets">>) {
  setState(patch);
}

// Créations faites ailleurs (modale de devis, panier, réservation, Academy, support) : rechargement différé
// pour laisser la requête de création aboutir.
let busBound = false;
function bindBus() {
  if (busBound || typeof window === "undefined") return;
  busBound = true;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const later = () => {
    if (!state.userId) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void reloadClientData(), 900);
  };
  onAny(["QUOTE_CREATED", "ORDER_COMPLETED", "PRO_BOOKED", "COURSE_ENROLLED", "TICKET_CREATED"], later);
  on("USER_LOGGED_OUT", () => setState(EMPTY));
  // Connexion / restauration de session : les données d'un compte précédent ne sont jamais réutilisées.
  on("USER_LOGGED_IN", () => {
    setState(EMPTY);
    if (getSession().user?.role === "CLIENT") void reloadClientData();
  });
}

/** Données du client connecté (chargées au premier usage et à chaque changement de compte). */
export function useClientData(): ClientDataState {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const userId = getSession().isLoggedIn ? getSession().user?.id : null;
  // Chargé seulement dans l'espace client (le tableau de bord appelle ce hook quel que soit le rôle).
  const isClientSpace = getSession().user?.role === "CLIENT";

  useEffect(() => {
    bindBus();
    if (!isClientSpace || !userId || userId === "guest") return;
    if (state.userId !== userId || (!state.loaded && !state.loading)) void reloadClientData();
  }, [userId, isClientSpace]);

  return snapshot.userId === userId ? snapshot : EMPTY;
}
