/** Données de démo : dates relatives, images et identifiants stables. */
const DAY = 24 * 3600 * 1000;
export const daysAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString();
export const inDays = (n: number) => new Date(Date.now() + n * DAY).toISOString();

export const IMG = {
  boutique: "/images/pages/boutique.webp",
  infra: "/images/pages/infrastructures.webp",
  network: "/images/pages/banner-network.webp",
  code: "/images/pages/banner-code.webp",
  academy: "/images/pages/academy.webp",
  solutions: "/images/pages/solutions.webp",
  marketplace: "/images/pages/marketplace.webp",
  conseil: "/images/pages/conseil.webp",
};

export const ID = {
  client: "usr-test-client",
  pro: "usr-test-pro",
  vendor1: "usr-test-vendeur-1",
  vendor2: "usr-test-vendeur-2",
  trainer1: "usr-test-formateur-1",
  trainer2: "usr-test-formateur-2",
  ambassador: "usr-test-ambassadeur",
  partner: "usr-test-partenaire",
  admin: "usr-test-admin",
  proPending: "usr-test-pro-attente",
  vendorPending: "usr-test-vendeur-attente",
} as const;
