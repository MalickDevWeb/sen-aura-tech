/**
 * Schémas de validation du domaine b (boutique, panier / commande, espace vendeur, réservations Marketplace).
 * UNE source pour :
 *   - les formulaires (VendorProductUploadForm, VendeurProfileEditor, CartDrawer, commande express, réservation) ;
 *   - le contrat (shop.ts décrit les mêmes règles, que le backend Rust revalide : 400 { error, fieldErrors }).
 *
 * Fichier séparé de `shop.ts` : le générateur `npm run contract` (Node, sans alias `@/`) importe le registre
 * des routes, il ne doit donc pas charger zod / `@/shared/validation`.
 */
import {
  amountFCFA,
  futureDate,
  intRange,
  longText,
  oneOf,
  personName,
  phoneSN,
  shortText,
  z,
} from "@/shared/validation";
import { referrerCodeField } from "./ambassadors/referral";

export const PRODUCT_STATUSES = ["PUBLIE", "BROUILLON", "SUSPENDU"] as const;
export const VENDOR_PRODUCT_STATUSES = ["PUBLIE", "BROUILLON"] as const;
export const ORDER_STATUSES = ["EN_ATTENTE", "EN_PREPARATION", "EXPEDIEE", "LIVREE", "ANNULEE"] as const;
export const PAYMENT_STATUSES = ["EN_ATTENTE", "SUCCES", "ECHEC"] as const;
export const CHECKOUT_PAYMENT_METHODS = ["wave", "orange_money"] as const;

export const PRODUCT_LIMITS = {
  priceMax: 100_000_000,
  stockMax: 100_000,
  galleryMax: 3,
  quantityMax: 99,
  linesMax: 50,
} as const;

/** Média : https/http, chemin du site, data URL image/vidéo ou URL d'objet (gros fichier). */
const MEDIA_URL =
  /^(https?:\/\/[^\s<>"']+|\/[^\s<>"']*|data:(image|video)\/[\w.+-]+;base64,[A-Za-z0-9+/=]+|blob:[^\s<>"']+)$/;
export const mediaUrl = (label: string) =>
  z
    .string({ message: `${label} est obligatoire.` })
    .trim()
    .min(1, `${label} est obligatoire.`)
    .max(1_500_000, `${label} : fichier trop volumineux.`)
    .regex(MEDIA_URL, `${label} : adresse de média invalide.`);

/** Identifiant technique (produit, prestataire) : lettres, chiffres, tirets, soulignés. */
const entityId = (label: string) =>
  z
    .string({ message: `${label} est obligatoire.` })
    .trim()
    .regex(/^[A-Za-z0-9_-]{1,80}$/, `${label} n'est pas valide.`);

const optionalShort = (label: string, max = 120) => shortText(label, { required: false, max }).optional();
const optionalLong = (label: string, max = 3000) => longText(label, { required: false, max }).optional();

const specsSchema = z
  .record(
    shortText("Le nom de caractéristique", { min: 1, max: 60 }),
    shortText("La valeur de caractéristique", { min: 1, max: 200 }),
  )
  .refine((r) => Object.keys(r).length <= 20, "20 caractéristiques maximum.");

/* ------------------------------------------------------------------ */
/* Produits                                                            */
/* ------------------------------------------------------------------ */

const productFields = {
  name: shortText("Le nom du produit", { min: 2, max: 160 }),
  category: shortText("La catégorie", { min: 2, max: 150 }),
  brand: optionalShort("La marque", 80),
  priceFCFA: amountFCFA("Le prix", { min: 1, max: PRODUCT_LIMITS.priceMax }),
  stock: intRange("Le stock", 0, PRODUCT_LIMITS.stockMax),
  mainMediaUrl: mediaUrl("Le média principal"),
  mediaType: oneOf(["image", "video"] as const, "Le type de média").optional(),
  galleryImages: z
    .array(mediaUrl("La photo complémentaire"))
    .max(PRODUCT_LIMITS.galleryMax, "3 photos complémentaires maximum.")
    .optional(),
  videoUrl: z.union([z.literal(""), mediaUrl("La vidéo")]).optional(), // vide = pas de vidéo (retirée)
  description: optionalLong("La description", 5000),
  specs: specsSchema.optional(),
};

/** Création d'un produit par un vendeur (POST /api/vendor/products) : média principal obligatoire. */
export const vendorProductCreateSchema = z.object({
  ...productFields,
  status: oneOf(VENDOR_PRODUCT_STATUSES, "Le statut").optional(),
});

/** Modification par le vendeur (PUT /api/vendor/products/:id) : champs partiels. */
export const vendorProductUpdateSchema = vendorProductCreateSchema.partial();

/** Création par l'admin (POST /api/db/products) : média facultatif, mise en avant et suspension possibles. */
export const adminProductCreateSchema = z.object({
  ...productFields,
  mainMediaUrl: mediaUrl("L'image").optional(),
  status: oneOf(PRODUCT_STATUSES, "Le statut").optional(),
  featured: z.boolean().optional(),
});

export const adminProductUpdateSchema = adminProductCreateSchema.partial();

/**
 * Alias historiques acceptés avant validation : `title` → name, `price` → priceFCFA, `image` / `imageUrl` → mainMediaUrl.
 * Les clés inconnues (ownerId, vendorId…) sont ensuite ignorées par le schéma : le propriétaire vient du jeton.
 */
export function normalizeProductBody(body: unknown): Record<string, unknown> {
  const b = body && typeof body === "object" && !Array.isArray(body) ? { ...(body as Record<string, unknown>) } : {};
  if (b.name === undefined && b.title !== undefined) b.name = b.title;
  if (b.priceFCFA === undefined && b.price !== undefined) b.priceFCFA = b.price;
  if (b.mainMediaUrl === undefined || b.mainMediaUrl === "") {
    const alias = b.image || b.imageUrl;
    if (alias) b.mainMediaUrl = alias;
    else if (b.mainMediaUrl === "") delete b.mainMediaUrl;
  }
  for (const k of ["brand", "description", "videoUrl"]) if (b[k] === "" || b[k] === null) delete b[k];
  return b;
}

/* ------------------------------------------------------------------ */
/* Panier / commande                                                   */
/* ------------------------------------------------------------------ */

const customerBase = {
  address: shortText("L'adresse de livraison", { min: 3, max: 200 }),
  region: optionalShort("La région", 60),
};

const checkoutBase = {
  items: z
    .array(
      z.object({ productId: entityId("Le produit"), quantity: intRange("La quantité", 1, PRODUCT_LIMITS.quantityMax) }),
    )
    .min(1, "Votre panier est vide.")
    .max(PRODUCT_LIMITS.linesMax, `${PRODUCT_LIMITS.linesMax} articles différents maximum par commande.`),
  paymentMethod: oneOf(CHECKOUT_PAYMENT_METHODS, "Le moyen de paiement"),
  channel: oneOf(["PANIER", "EXPRESS"] as const, "Le canal").optional(),
  /** Matricule du parrain (lien ?amb=) : mis en forme, ignoré sans erreur s'il est mal formé. */
  referrerCode: referrerCodeField,
};

/** Commande d'un utilisateur connecté : nom et téléphone facultatifs (ceux du compte par défaut). */
export const checkoutSchema = z.object({
  ...checkoutBase,
  customer: z.object({
    ...customerBase,
    fullName: personName("Le nom").optional(),
    phone: phoneSN("Le téléphone").optional(),
  }),
});

/** Commande sans compte (invité) : nom et téléphone obligatoires. */
export const guestCheckoutSchema = z.object({
  ...checkoutBase,
  customer: z.object({
    ...customerBase,
    fullName: personName("Le nom"),
    phone: phoneSN("Le téléphone"),
  }),
});

/** Changement de statut par le vendeur (PUT /api/vendor/orders/:id/status). */
export const vendorOrderStatusSchema = z.object({ status: oneOf(ORDER_STATUSES, "Le statut") });

/** Mise à jour d'une commande par l'admin (PUT /api/db/orders/:id). */
export const adminOrderUpdateSchema = z
  .object({
    status: oneOf(ORDER_STATUSES, "Le statut").optional(),
    paymentStatus: oneOf(PAYMENT_STATUSES, "Le statut de paiement").optional(),
  })
  .refine(
    (v) => v.status !== undefined || v.paymentStatus !== undefined,
    "Indiquez un statut ou un statut de paiement.",
  );

/* ------------------------------------------------------------------ */
/* Fiche boutique                                                      */
/* ------------------------------------------------------------------ */

export const vendorProfileSchema = z.object({
  shopName: shortText("Le nom de la boutique", { min: 2, max: 120 }),
  category: optionalShort("La catégorie", 150),
  region: optionalShort("La région", 60),
  address: optionalShort("L'adresse", 200),
  /** Vide autorisé (aucun numéro public). */
  phone: z
    .preprocess((v) => (v === "" || v === null ? undefined : v), phoneSN("Le téléphone").optional())
    .transform((v) => v ?? ""),
  description: optionalLong("La présentation", 3000),
  guarantees: optionalLong("Les garanties", 2000),
  /** Vide autorisé (pas de logo). */
  logo: z
    .preprocess((v) => (v === "" || v === null ? undefined : v), mediaUrl("Le logo").optional())
    .transform((v) => v ?? ""),
  isOpen: z.boolean({ message: "L'état de la boutique est invalide." }).optional(),
});

/* ------------------------------------------------------------------ */
/* Réservation Marketplace                                             */
/* ------------------------------------------------------------------ */

export const bookingSchema = z.object({
  proId: entityId("Le professionnel"),
  date: z
    .string({ message: "La date est obligatoire." })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "La date doit être au format AAAA-MM-JJ.")
    .pipe(futureDate("La date")),
  time: z
    .string({ message: "L'heure est obligatoire." })
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "L'heure doit être au format HH:MM.")
    .refine((t) => t >= "07:00" && t <= "20:00", "Les interventions ont lieu entre 07:00 et 20:00."),
  address: shortText("L'adresse d'intervention", { min: 5, max: 200 }),
  description: optionalLong("La description du besoin", 1000),
});

/** Réservation sans compte : nom et téléphone en plus (POST /api/marketplace/book sans session). */
export const guestBookingSchema = bookingSchema.extend({
  guestName: personName("Votre nom"),
  guestPhone: phoneSN("Le téléphone"),
});

export type VendorProductInput = z.output<typeof vendorProductCreateSchema>;
export type CheckoutInput = z.output<typeof checkoutSchema>;
export type BookingInput = z.output<typeof bookingSchema>;
export type VendorProfileInput = z.output<typeof vendorProfileSchema>;
