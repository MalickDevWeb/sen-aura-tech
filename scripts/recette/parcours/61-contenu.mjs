/**
 * Parcours « contenu du site » : l'admin publie une offre de recrutement « Recette » (brouillon invisible, publiée
 * visible du public, modifiée, fermée), remplace un visuel du site (visible du public), le remplace encore, restaure
 * le brouillon, le retire puis supprime ses brouillons (code PIN) ; un client est refusé partout (403).
 * La configuration globale (`config: null` en production) n'est jamais enregistrée : seuls ses refus sont joués.
 * Uniquement par les fonctions de l'interface (configApi, recrutementApi, siteVisualsApi).
 */
const attendre = () => new Promise((r) => setTimeout(r, 1500));
async function patienter(lire, ok) {
  let r;
  for (let i = 0; i < 10; i++) {
    r = await lire();
    if (ok(r)) return r;
    await attendre();
  }
  return r;
}
const REFUS = "Accès réservé à ce type de compte.";
const SLOT = "rejoindre.hero";
// Visuel livré avec le site lui-même : sans effet visible si le ménage échouait.
const URL_1 = "https://www.senauratech.com/images/pages/rejoindre-equipe.webp";
const URL_2 = `${URL_1}?recette=2`;

export default async function ({ jiti, login, nouveauCompte, check, comptes }) {
  const { configApi } = await jiti.import("@/services/api/endpoints/config.ts");
  const { recrutementApi } = await jiti.import("@/services/api/endpoints/recrutement.ts");
  const { siteVisualsApi } = await jiti.import("@/services/api/endpoints/site-visuals.ts");

  const client = await nouveauCompte("CLIENT", "Recette Client Contenu"); // laisse la session ADMIN

  // ---- Configuration globale : lecture publique, refus seulement ----
  const conf = await configApi.get();
  check(conf.ok, "configuration du site lisible", `${conf.status} ${conf.error}`);
  const confKo = await configApi.save("pas un objet");
  check(
    confKo.status === 400 && confKo.error === "Configuration invalide.",
    "configuration non objet : 400 « Configuration invalide. »",
    `${confKo.status} ${confKo.error}`,
  );

  // ---- Offre de recrutement ----
  const offre = {
    title: "Recette offre développeur",
    type: "STAGE",
    location: "Dakar",
    workMode: "HYBRIDE",
    description: "Recette : offre créée par la recette réelle, à ignorer.",
    profile: "Recette : profil recherché quelconque.",
  };
  const titreCourt = await recrutementApi.createOffer({ ...offre, title: "Rec" });
  check(
    titreCourt.status === 400 &&
      titreCourt.error === "Le titre : 5 caractères minimum." &&
      titreCourt.data?.fieldErrors?.title,
    "titre de 3 caractères : 400 au message exact (fieldErrors.title)",
    `${titreCourt.status} ${titreCourt.error}`,
  );
  const cree = await recrutementApi.createOffer(offre);
  const o = cree.data?.offer;
  check(
    cree.status === 201 && o?.status === "BROUILLON" && /^OFR-\d{4}-\d{4}$/.test(o?.id ?? ""),
    "offre créée en BROUILLON (OFR-AAAA-NNNN)",
    `${cree.status} ${cree.error} ${o?.id}`,
  );
  if (o?.id) {
    const admin = await patienter(
      () => recrutementApi.offers(),
      (r) => r.data?.offers?.some((x) => x.id === o.id),
    );
    check(
      admin.data?.offers?.some((x) => x.id === o.id),
      "l'offre figure dans la liste admin",
      `${admin.status} ${admin.error}`,
    );
    const filtre = await recrutementApi.offers("ARCHIVEE");
    check(
      filtre.status === 400 && filtre.error === "Le filtre « status » n'est pas valide.",
      "filtre de statut hors liste : 400 au message exact",
      `${filtre.status} ${filtre.error}`,
    );
    const cache = await recrutementApi.publicOffers();
    check(cache.ok && !cache.data.offers.some((x) => x.id === o.id), "brouillon invisible du public", cache.error);
    const saut = await recrutementApi.setOfferStatus(o.id, { status: "POURVUE" });
    check(
      saut.status === 409 && saut.error === "Passage impossible de « Brouillon » à « Pourvue ».",
      "Brouillon → Pourvue : 409 au message exact",
      `${saut.status} ${saut.error}`,
    );
    const pub = await recrutementApi.setOfferStatus(o.id, { status: "PUBLIEE" });
    check(
      pub.ok && pub.data?.offer?.status === "PUBLIEE" && pub.data.offer.publishedAt,
      "offre publiée (publishedAt)",
      `${pub.status} ${pub.error}`,
    );
    const visible = await patienter(
      () => recrutementApi.publicOffers("STAGE"),
      (r) => r.data?.offers?.some((x) => x.id === o.id),
    );
    check(
      visible.data?.offers?.some((x) => x.id === o.id),
      "le public voit l'offre publiée (filtre STAGE)",
      `${visible.status} ${visible.error}`,
    );
    const modif = await recrutementApi.updateOffer(o.id, { ...offre, title: "Recette offre développeur (modifiée)" });
    check(
      modif.ok && modif.data?.offer?.status === "PUBLIEE" && modif.data.offer.title.endsWith("(modifiée)"),
      "offre modifiée, statut inchangé",
      `${modif.status} ${modif.error}`,
    );
    const relue = await patienter(
      () => recrutementApi.publicOffers(),
      (r) => r.data?.offers?.find((x) => x.id === o.id)?.title?.endsWith("(modifiée)"),
    );
    check(
      relue.data?.offers?.find((x) => x.id === o.id)?.title?.endsWith("(modifiée)"),
      "le public lit le nouveau titre",
      relue.error,
    );
    const ferme = await recrutementApi.setOfferStatus(o.id, { status: "FERMEE" });
    check(ferme.ok && ferme.data?.offer?.status === "FERMEE", "offre fermée", `${ferme.status} ${ferme.error}`);
    const partie = await patienter(
      () => recrutementApi.publicOffers(),
      (r) => r.ok && !r.data.offers.some((x) => x.id === o.id),
    );
    check(
      partie.ok && !partie.data.offers.some((x) => x.id === o.id),
      "offre fermée : plus visible du public",
      partie.error,
    );
    const inconnue = await recrutementApi.setOfferStatus("OFR-2000-9999", { status: "FERMEE" });
    check(
      inconnue.status === 404 && inconnue.error === "Offre introuvable.",
      "offre inconnue : 404 « Offre introuvable. »",
      `${inconnue.status} ${inconnue.error}`,
    );
  }

  // ---- Visuels du site ----
  const slotInconnu = await siteVisualsApi.replace("recette.inconnu", { url: URL_1 });
  check(
    slotInconnu.status === 400 && slotInconnu.error === "Emplacement de visuel inconnu.",
    "emplacement inconnu : 400 au message exact",
    `${slotInconnu.status} ${slotInconnu.error}`,
  );
  const http = await siteVisualsApi.replace(SLOT, { url: "http://exemple.sn/a.png" });
  check(
    http.status === 400 && http.error === "Adresse du visuel invalide (https:// attendu).",
    "adresse http:// : 400 au message exact",
    `${http.status} ${http.error}`,
  );
  const avant = await siteVisualsApi.list();
  check(avant.ok, "visuels publics lisibles", avant.error);
  if (avant.data?.visuals?.some((v) => v.slot === SLOT)) {
    check(true, `emplacement ${SLOT} déjà remplacé par quelqu'un : visuels non modifiés (non couvert)`);
  } else {
    const mesBrouillons = [];
    const r1 = await siteVisualsApi.replace(SLOT, { url: URL_1, alt: "Recette visuel 1" });
    check(
      r1.ok && r1.data?.visual?.url === URL_1 && !r1.data.draft,
      "visuel remplacé (aucun brouillon : l'emplacement montrait le visuel livré)",
      `${r1.status} ${r1.error}`,
    );
    const vu = await patienter(
      () => siteVisualsApi.list(),
      (r) => r.data?.visuals?.some((v) => v.slot === SLOT && v.url === URL_1),
    );
    check(
      vu.data?.visuals?.some((v) => v.slot === SLOT && v.alt === "Recette visuel 1"),
      "le public voit le nouveau visuel",
      vu.error,
    );
    const r2 = await siteVisualsApi.replace(SLOT, { url: URL_2, alt: "Recette visuel 2" });
    const d1 = r2.data?.draft;
    check(
      r2.ok && r2.data.visual.url === URL_2 && d1?.reason === "REMPLACE" && d1.url === URL_1 && /^VIS-\d+$/.test(d1.id),
      "second remplacement : l'ancien devient brouillon REMPLACE",
      `${r2.status} ${r2.error} ${JSON.stringify(d1)}`,
    );
    if (d1?.id) {
      const liste = await siteVisualsApi.drafts();
      check(
        liste.ok && liste.data.drafts.some((d) => d.id === d1.id),
        "le brouillon figure dans mes brouillons",
        liste.error,
      );
      const rest = await siteVisualsApi.restore(d1.id);
      check(
        rest.ok && rest.data.visual.url === URL_1 && rest.data.draft?.url === URL_2,
        "brouillon restauré ; le visuel en place devient brouillon",
        `${rest.status} ${rest.error}`,
      );
      if (rest.data?.draft?.id) mesBrouillons.push(rest.data.draft.id);
    }
    const retrait = await siteVisualsApi.remove(SLOT);
    check(
      retrait.ok && retrait.data.draft?.reason === "RETIRE" && retrait.data.draft.url === URL_1,
      "visuel retiré (brouillon RETIRE)",
      `${retrait.status} ${retrait.error}`,
    );
    if (retrait.data?.draft?.id) mesBrouillons.push(retrait.data.draft.id);
    const parti = await patienter(
      () => siteVisualsApi.list(),
      (r) => r.ok && !r.data.visuals.some((v) => v.slot === SLOT),
    );
    check(
      parti.ok && !parti.data.visuals.some((v) => v.slot === SLOT),
      "le public revoit le visuel livré avec le site",
      parti.error,
    );
    const encore = await siteVisualsApi.remove(SLOT);
    check(
      encore.status === 404 && encore.error === "Aucun visuel remplacé à cet emplacement.",
      "second retrait : 404 au message exact",
      `${encore.status} ${encore.error}`,
    );
    if (mesBrouillons[0]) {
      const sansPin = await siteVisualsApi.purge(mesBrouillons[0], "");
      check(
        sansPin.status === 400 &&
          sansPin.error === "Saisissez votre code PIN pour confirmer la suppression définitive.",
        "suppression définitive sans PIN : 400 au message exact",
        `${sansPin.status} ${sansPin.error}`,
      );
    }
    for (const id of mesBrouillons) {
      const p = await siteVisualsApi.purge(id, comptes.ADMIN.pin);
      check(
        p.ok && p.data?.deleted === true,
        `brouillon ${id} supprimé définitivement (PIN de l'admin)`,
        `${p.status} ${p.error}`,
      );
    }
    const restants = await siteVisualsApi.drafts();
    check(
      restants.ok && !restants.data.drafts.some((d) => mesBrouillons.includes(d.id)),
      "plus aucun de mes brouillons",
      restants.error,
    );
    const fantome = await siteVisualsApi.restore("VIS-999999");
    check(
      fantome.status === 404 && fantome.error === "Brouillon introuvable.",
      "brouillon inconnu : 404 au message exact",
      `${fantome.status} ${fantome.error}`,
    );
  }

  // ---- Un client : refusé partout ----
  await login(client);
  const c1 = await configApi.save("pas un objet");
  check(
    c1.status === 403 && c1.error === REFUS,
    "client : enregistrer la configuration → 403",
    `${c1.status} ${c1.error}`,
  );
  const c2 = await recrutementApi.createOffer(offre);
  check(c2.status === 403 && c2.error === REFUS, "client : créer une offre → 403", `${c2.status} ${c2.error}`);
  const c3 = await recrutementApi.offers();
  check(c3.status === 403 && c3.error === REFUS, "client : liste admin des offres → 403", `${c3.status} ${c3.error}`);
  const c4 = await siteVisualsApi.replace(SLOT, { url: URL_1 });
  check(c4.status === 403 && c4.error === REFUS, "client : remplacer un visuel → 403", `${c4.status} ${c4.error}`);
  const c5 = await siteVisualsApi.drafts();
  check(c5.status === 403 && c5.error === REFUS, "client : brouillons des visuels → 403", `${c5.status} ${c5.error}`);
  const c6 = await recrutementApi.publicOffers();
  check(c6.ok, "client : les offres publiques restent lisibles", c6.error);
}
