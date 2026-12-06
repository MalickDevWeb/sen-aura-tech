/** Sélection de la commande en cours à afficher en haut de l'accueil mobile. */
export const GUEST_CLAIMS_KEY = "sat_commandes_a_rattacher";
const CLAIM_TTL_MS = 24 * 60 * 60 * 1000;

const STATUS_LABELS: Record<string, string> = {
  EN_ATTENTE: "en attente",
  EN_PREPARATION: "en préparation",
  EXPEDIEE: "en livraison",
};

export interface ActiveOrderBanner {
  id: string;
  statusLabel: string;
}

export interface StoredOrderClaim {
  orderId?: string;
  savedAt?: number;
}

/** Retourne la commande en cours à afficher dans le bandeau, ou null s'il n'y en a aucune. */
export function pickBannerOrder(
  orders: ReadonlyArray<{ id: string; status?: string }>,
  guestClaims: ReadonlyArray<StoredOrderClaim> = [],
  now = Date.now(),
): ActiveOrderBanner | null {
  const active = orders.find((o) => o.status !== "LIVREE" && o.status !== "ANNULEE");
  if (active) {
    return {
      id: active.id,
      statusLabel: (active.status && STATUS_LABELS[active.status]) || "en attente",
    };
  }
  const validClaims = guestClaims.filter(
    (c) =>
      typeof c?.orderId === "string" &&
      c.orderId &&
      Number.isFinite(c.savedAt) &&
      now - Number(c.savedAt) < CLAIM_TTL_MS,
  );
  const latestClaim = validClaims[validClaims.length - 1];
  if (latestClaim?.orderId) {
    return { id: latestClaim.orderId, statusLabel: "en cours" };
  }
  return null;
}
