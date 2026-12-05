/**
 * Parcours « prestations 1 : fiche » : un prestataire (créé par l'admin) complète sa fiche Marketplace (zones
 * d'intervention, tarif), publie une réalisation avec une image minuscule téléversée sur Cloudinary, ne peut ni
 * s'attribuer une note ni le badge « Certifié » ; l'admin le certifie ; la fiche est visible sur la marketplace
 * publique, retrouvée par les filtres métier et ville de l'écran. Fonctions de l'interface (providerApi, adminApi…).
 * Laisse dans `etat.prestations` : pro, ficheId, region, realisationId, media.
 */
/** PNG 1×1 transparent (67 octets). */
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

export default async function ({ jiti, call, login, deconnecter, nouveauCompte, check, etat }) {
  const { providerApi } = await jiti.import("@/services/api/endpoints/provider.ts");
  const { adminApi } = await jiti.import("@/services/api/endpoints/admin.ts");
  const { uploadsApi } = await jiti.import("@/services/api/endpoints/uploads.ts");
  const { marketplaceApi } = await jiti.import("@/services/api/endpoints/marketplace.ts");
  const { groupOf } = await jiti.import("@/shared/components/catalog/categoryGroups.ts");
  const { METIERS } = await jiti.import("@/features/marketplace/constants/metiers.ts");
  const { cloudinaryFormData } = await jiti.import("@/services/api/media-upload/cloudinary-direct.ts");
  const region = "Thiès";

  const pro = await nouveauCompte("PROFESSIONAL", "Recette Pro Plombier");
  await login(pro);
  const avant = await providerApi.profile();
  check(
    avant.ok && avant.data?.profile?.profileStatus === "ACTIVE",
    "fiche du pro lisible, profil actif",
    `${avant.status} ${avant.error}`,
  );

  // 1. Fiche complète : zones d'intervention, tarif ; les champs gérés par la plateforme sont ignorés.
  const fiche = await providerApi.saveProfile({
    fullName: "Recette Pro Plombier",
    category: "Plomberie",
    region,
    phone: pro.phone,
    hourlyRateFCFA: 6000,
    skills: ["Recherche de fuite", "Chauffe-eau"],
    bio: "Recette : plombier de test.",
    coverageAreas: ["Thiès", "Mbour", "Thiès"],
    isOnline: true,
    rating: 5,
    reviewsCount: 99,
    verified: true,
    completedJobs: 42,
  });
  const p = fiche.data?.profile;
  check(fiche.ok && p?.exists === true && p?.id, "fiche enregistrée", `${fiche.status} ${fiche.error}`);
  check(
    p?.category === "Plomberie" && p?.region === region && p?.hourlyRateFCFA === 6000,
    "spécialité, ville, tarif enregistrés",
    JSON.stringify(p),
  );
  check(
    JSON.stringify(p?.coverageAreas) === JSON.stringify(["Thiès", "Mbour"]),
    "zones d'intervention dédoublonnées",
    JSON.stringify(p?.coverageAreas),
  );
  check(
    p?.rating === 0 && p?.reviewsCount === 0 && p?.verified === false && p?.completedJobs === 0,
    "le pro ne s'attribue ni note, ni avis, ni badge certifié, ni missions (champs ignorés)",
    JSON.stringify(p),
  );
  const ficheId = p?.id;

  const partiel = await providerApi.updateProfile({ coverageAreas: ["Thiès", "Mbour", "Tivaouane"], isOnline: false });
  check(
    partiel.ok && partiel.data?.profile?.isOnline === false && partiel.data?.profile?.coverageAreas?.length === 3,
    "mise à jour partielle : zone ajoutée, hors ligne",
    `${partiel.status} ${partiel.error}`,
  );
  const enLigne = await providerApi.updateProfile({ isOnline: true });
  check(
    enLigne.ok && enLigne.data?.profile?.available === true,
    "de nouveau en ligne",
    `${enLigne.status} ${enLigne.error}`,
  );
  const tarif = await providerApi.updateProfile({ hourlyRateFCFA: 100 });
  check(
    tarif.status === 400 && tarif.error === "Le tarif horaire : minimum 500 FCFA.",
    "tarif sous 500 FCFA refusé (400, message du contrat)",
    `${tarif.status} ${tarif.error}`,
  );
  const badge = await adminApi.verifyProvider(ficheId, true);
  check(badge.status === 403, "le pro ne peut pas se certifier lui-même (403)", `${badge.status} ${badge.error}`);

  // 2. Portfolio : une image minuscule téléversée (signature serveur puis envoi direct à Cloudinary).
  const fichier = new Blob([Buffer.from(PNG, "base64")], { type: "image/png" });
  const sig = await uploadsApi.sign({
    folder: "sen_aura_pro_portfolio",
    resourceType: "image",
    filename: "recette.png",
    size: fichier.size,
    mimeType: "image/png",
  });
  check(sig.ok && sig.data?.uploadUrl, "signature d'envoi d'une image de portfolio", `${sig.status} ${sig.error}`);
  let media = null;
  if (sig.ok) {
    const envoi = await fetch(sig.data.uploadUrl, {
      method: "POST",
      body: cloudinaryFormData(fichier, "recette.png", sig.data),
    });
    const json = await envoi.json().catch(() => ({}));
    check(
      envoi.ok && json.secure_url,
      "image envoyée à Cloudinary",
      `${envoi.status} ${JSON.stringify(json).slice(0, 200)}`,
    );
    if (json.secure_url) media = { url: json.secure_url, publicId: json.public_id };
  }
  const sansMedia = await providerApi.createPortfolioItem({ title: "Recette chantier", location: "Thiès" });
  check(
    sansMedia.status === 400 && sansMedia.error === "La photo ou vidéo principale est obligatoire.",
    "réalisation sans média refusée (400)",
    `${sansMedia.status} ${sansMedia.error}`,
  );
  const real = await providerApi.createPortfolioItem({
    title: "Recette réfection salle de bain",
    location: "Thiès",
    description: "Recette : remplacement de la tuyauterie.",
    estimatedCostFCFA: 150000,
    executionTime: "3 jours",
    mainMediaUrl: media?.url ?? "",
    mainMediaType: "image",
    proId: "un-autre",
  });
  const r = real.data?.portfolio;
  check(
    real.status === 201 && r?.proUserId === pro.id && r?.isActive === true && r?.category === "Plomberie",
    "réalisation publiée (au nom du compte, spécialité de la fiche)",
    `${real.status} ${real.error} ${JSON.stringify(r)}`,
  );
  const masque = await providerApi.updatePortfolioItem(r?.id, { isActive: false });
  check(
    masque.ok && masque.data?.portfolio?.isActive === false,
    "réalisation masquée",
    `${masque.status} ${masque.error}`,
  );
  const miens = await providerApi.portfolio();
  check(
    miens.ok && miens.data?.portfolio?.some((x) => x.id === r?.id),
    "le pro voit sa réalisation masquée",
    miens.error,
  );

  // 3. Un client ne voit pas la réalisation masquée, puis la voit une fois réaffichée.
  const client = await nouveauCompte("CLIENT", "Recette Client Prestations");
  await login(client);
  const cache = await providerApi.portfolio(ficheId);
  check(
    cache.ok && !cache.data?.portfolio?.some((x) => x.id === r?.id),
    "réalisation masquée invisible d'un client",
    `${cache.status} ${cache.error}`,
  );
  const autre = await providerApi.updatePortfolioItem(r?.id, { isActive: true });
  check(
    autre.status === 403,
    "un client ne modifie pas la réalisation d'un pro (403)",
    `${autre.status} ${autre.error}`,
  );
  await login(pro);
  await providerApi.updatePortfolioItem(r?.id, { isActive: true });
  await login(client);
  const visible = await providerApi.portfolio(pro.id);
  check(
    visible.ok && visible.data?.portfolio?.some((x) => x.id === r?.id && x.mainMediaUrl === media?.url),
    "réalisation visible du client (par l'id du compte du pro)",
    `${visible.status} ${visible.error}`,
  );

  // 4. Certification par l'admin (badge « Certifié »).
  await login("ADMIN");
  const certif = await adminApi.verifyProvider(ficheId, true);
  check(
    certif.ok && certif.data?.provider?.verified === true,
    "admin : prestataire certifié",
    `${certif.status} ${certif.error}`,
  );
  const sansVerified = await call("PUT", `/api/admin/providers/${ficheId}/verify`, {});
  check(
    sansVerified.status === 400 && sansVerified.error === "« verified » doit valoir vrai ou faux.",
    "certification sans « verified » refusée (400)",
    `${sansVerified.status} ${sansVerified.error}`,
  );
  const inconnue = await adminApi.verifyProvider("01a00000-0000-7000-8000-000000000000", true);
  check(
    inconnue.status === 404 && inconnue.error === "Prestataire introuvable.",
    "certification d'une fiche inconnue (404)",
    `${inconnue.status} ${inconnue.error}`,
  );

  // 5. Marketplace publique (visiteur sans session), filtres métier et ville comme l'écran.
  deconnecter();
  let pub = null;
  for (let i = 0; i < 10; i++) {
    const liste = await marketplaceApi.listProviders();
    pub = liste.data?.providers?.find((x) => x.id === ficheId);
    if (pub?.verified && pub?.hourlyRateFCFA === 6000) break;
    await new Promise((res) => setTimeout(res, 1500));
  }
  check(
    pub?.verified === true && pub?.fullName === "Recette Pro Plombier" && pub?.available === true,
    "fiche visible du public, badge certifié, disponible",
    JSON.stringify(pub),
  );
  const liste = (await marketplaceApi.listProviders()).data?.providers ?? [];
  const parMetier = liste.filter((x) => groupOf(x.category, METIERS) === "plombier");
  const parVille = liste.filter((x) => x.region === region);
  check(
    parMetier.some((x) => x.id === ficheId) && parVille.some((x) => x.id === ficheId),
    "trouvée par les filtres « Plombier » et « Thiès »",
  );
  check(
    !liste.filter((x) => groupOf(x.category, METIERS) === "electricien").some((x) => x.id === ficheId),
    "absente du filtre « Électricien »",
  );

  etat.prestations = { pro, client, ficheId, region, realisationId: r?.id, media };
}
