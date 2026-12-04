/**
 * Faux serveur (commerce) : note publique du vendeur sur sa fiche boutique (M23). Le backend la tient dans la
 * projection BoutiquesLues (NotePubliqueRecalculee d'avis) ; ici elle est recalculée à la lecture depuis les avis
 * PUBLIÉS qui ciblent le vendeur (0 et 0 avis tant qu'il n'est pas noté).
 */
import { reliability } from "@/domains/avis";
import type { VendorShopProfileDTO } from "../../../../contract/domains/shop.types";
import type { MockDbData } from "../../db";
import { reviews } from "../reviews/shared";

export function withPublicRating(db: MockDbData, shop: VendorShopProfileDTO): VendorShopProfileDTO {
  const notes = reviews(db)
    .filter((r) => r.targetUserId === shop.vendorId && r.targetRole === "VENDEUR" && r.status === "PUBLIE")
    .map((r) => r.rating);
  const { average, count } = reliability(notes);
  return { ...shop, rating: average, reviewsCount: count };
}
