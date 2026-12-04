/** Socle du contrat (figé et simulé) : configuration, santé, catalogue public et médias. */
import type { EndpointSpec } from "../endpoints";
import { E401, E403_ROLE } from "./foundation-errors";

export const FOUNDATION_PLATFORM: EndpointSpec[] = [
  {
    id: "config.get",
    method: "GET",
    path: "/api/config",
    auth: "public",
    response: "{ config: SystemConfig | null } (null = valeurs par défaut du frontend)",
    notes:
      "Configuration GLOBALE du site (textes, contacts, cofondateurs, vitrine, maintenance) : identique pour tous les visiteurs.",
    status: "done",
    owner: "socle",
  },
  {
    id: "config.save",
    method: "PUT",
    path: "/api/admin/config",
    auth: ["ADMIN"],
    request: "{ config: SystemConfig }",
    response: "{ updatedAt: string }",
    errors: [{ status: 400, when: "Config absente ou non objet" }, { status: 413, when: "> 1 Mo" }, E401, E403_ROLE],
    status: "done",
    owner: "socle",
  },
  {
    id: "health.get",
    method: "GET",
    path: "/api/health",
    auth: "public",
    response: "{ service, databaseConfigured: boolean, readDatabase: boolean, outboxLagSeconds: number, timestamp }",
    status: "done",
    owner: "socle",
  },
  {
    id: "catalog.products",
    method: "GET",
    path: "/api/db/products",
    auth: "public",
    response: "{ products: ProductDTO[] } — produits PUBLIÉS de tous les vendeurs (vendorId, vendorName)",
    notes: "Lecture publique uniquement ; écritures = domaine b.",
    status: "done",
    owner: "socle",
    usedBy: [
      "features/shop/api/boutique.api.ts",
      "features/shop/hooks/useBoutique.ts",
      "features/account/hooks/useDashboardData.ts",
    ],
  },
  {
    id: "catalog.courses",
    method: "GET",
    path: "/api/courses",
    auth: "public",
    response: "{ courses: CourseDTO[], count } — formations PUBLIÉES (alias GET /api/db/courses)",
    status: "done",
    owner: "socle",
    usedBy: ["features/academy/api/academy.api.ts", "features/account/hooks/useDashboardData.ts"],
  },
  {
    id: "catalog.providers",
    method: "GET",
    path: "/api/db/providers",
    auth: "public",
    response: "{ providers: ProfessionalDTO[] }",
    status: "done",
    owner: "socle",
    usedBy: ["features/marketplace/api/marketplace.api.ts", "features/account/hooks/useDashboardData.ts"],
  },
  {
    id: "media.upload",
    method: "POST",
    path: "/api/upload",
    auth: "user",
    request: "{ file: data URL base64, filename, folder (liste MEDIA_FOLDERS), resourceType: image|video|auto }",
    response: "UploadResultDTO { secure_url, public_id, format, bytes, original_filename, resource_type }",
    errors: [
      { status: 400, when: "Fichier non data URL ou dossier non autorisé" },
      { status: 413, when: "Image > 10 Mo, vidéo > 50 Mo, PDF > 20 Mo" },
      { status: 415, when: "Type non accepté (jpeg/png/webp/gif, mp4/webm/quicktime, pdf)" },
      E401,
    ],
    notes:
      "Compatibilité : le frontend envoie désormais le fichier directement à Cloudinary après signature " +
      "(POST /api/v1/techniques/medias/signatures). Règles dans contract/media.ts. " +
      "Mode démo : data URL (≤ 600 Ko, persistée) ou URL d'objet (jusqu'au rechargement).",
    status: "done",
    owner: "socle",
  },
  {
    id: "media.config",
    method: "GET",
    path: "/api/upload/config",
    auth: "public",
    response: "{ configured: boolean, cloudName?, provider }",
    notes:
      "configured = clés CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET présentes sur le serveur.",
    status: "done",
    owner: "socle",
  },
];
