/** Médias (mappers/medias.ts) : signature d'envoi direct (réponse type Rust et faux serveur) et réponse de Cloudinary. */
import { call, check, jiti, keeps, login, logout } from "./_harness.mjs";

const { toMediaSignature } = await jiti.import("@/services/api/mappers/medias.ts");
const { toUploadResult } = await jiti.import("@/services/api/mappers/platform.ts");

/* ---------------- Réponse « Rust » (snake_case, nombres en texte) ---------------- */
const rust = toMediaSignature({
  cloud_name: "senauratech",
  api_key: "123456789012345",
  timestamp: "1796300000",
  signature: "a94a8fe5ccb19ba61c4c0873d391e987982fbbd3",
  folder: "sen_aura_vendor_products",
  public_id: "c3f1e2",
  resource_type: "video",
  upload_url: "https://api.cloudinary.com/v1_1/senauratech/video/upload",
  max_bytes: "52428800",
});
check(
  rust.cloudName === "senauratech" &&
    rust.timestamp === 1796300000 &&
    rust.maxBytes === 52428800 &&
    rust.publicId === "c3f1e2" &&
    rust.resourceType === "video" &&
    rust.uploadUrl.endsWith("/video/upload"),
  "signature : snake_case et nombres en texte → forme du contrat",
);
check(toMediaSignature({ resourceType: "document" }).resourceType === "image", "type de ressource inconnu → image");

/* ---------------- Réponse de Cloudinary (envoi direct) ---------------- */
const cloud = toUploadResult({
  secure_url: "https://res.cloudinary.com/senauratech/image/upload/v1/sen_aura_avatars/c3f1e2.png",
  public_id: "sen_aura_avatars/c3f1e2",
  format: "png",
  bytes: 20480,
  original_filename: "photo",
  resource_type: "image",
  asset_id: "ignoré",
});
check(cloud.secure_url.startsWith("https://") && cloud.bytes === 20480, "réponse de Cloudinary → UploadResultDTO");

/* ---------------- Faux serveur ---------------- */
await login("771000002", "2222");
const raw = (
  await call("POST", "/api/v1/techniques/medias/signatures", {
    folder: "sen_aura_avatars",
    size: 2048,
    mimeType: "image/png",
  })
).data;
keeps(raw, toMediaSignature(raw), "signature du faux serveur");
logout();
