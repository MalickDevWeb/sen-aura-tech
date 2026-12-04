/**
 * Barèmes datés (routes v1, ADMIN) : historique, publication en ajout seul, refus 400 / 403 / 404 / 409 / 422,
 * et valeur appliquée figée dans les éléments créés.
 * Les versions publiées ici gardent les taux actuels ou prennent effet dans le futur : les autres suites ne
 * voient aucun changement de taux.
 */
const P = "/api/v1/paiements/admin/baremes-reversement";
const ACA = "/api/v1/academy/admin/baremes-academy";
const AMB = "/api/v1/ambassadeurs/admin/baremes-commission";
const PAR = "/api/v1/partenaires/admin/baremes-partenaire";
const FIS = "/api/v1/documents/admin/baremes-fiscaux";
const TAR = "/api/v1/abonnements/admin/tarifs-formules";
const inDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString();

export default async function ({ call, request, login, check, jiti }) {
  console.log("Barèmes datés");
  // Déconnexion = pot à cookies du faux serveur vidé (sat_session et sat_consultation).
  const { clearCookieJar } = await jiti.import("@/services/api/transport/mock/cookie-jar.ts");

  // Accès : ADMIN seulement.
  await login("771000002", "2222");
  const pro = await call("GET", ACA);
  check(
    pro.status === 403 && pro.error === "Accès réservé à ce type de compte.",
    "prestataire : lecture refusée (403)",
  );
  clearCookieJar();
  check((await call("GET", FIS)).status === 401, "sans session : 401");

  await login("771000009", "9999");

  // Historique : versions passées et version en vigueur, plus récentes d'abord.
  const aca = await call("GET", ACA);
  const [last, prev] = aca.data?.baremes ?? [];
  check(
    aca.ok && last?.trainerPercent === 70 && !last.validTo && prev?.validTo === last.validFrom,
    "academy : 70 % en vigueur, version précédente fermée à sa date",
    JSON.stringify(aca.data?.baremes?.slice(0, 2)),
  );
  const fis = await call("GET", FIS);
  const current = fis.data?.baremes?.filter((b) => b.current) ?? [];
  check(
    fis.ok && current.length === 1 && current[0].vatRate === 18,
    "fiscal : une seule version « current », TVA 18 %",
  );
  const ret = await call("GET", `${P}?origin=PARTENAIRES`);
  check(
    ret.ok &&
      ret.data.baremes.length >= 1 &&
      ret.data.baremes.every((b) => b.origin === "PARTENAIRES") &&
      ret.data.baremes[0].singlePending,
    "retraits : filtre par origine (partenaires : une seule demande en attente)",
  );

  // Validation : même schéma que le formulaire (400 + message du contrat).
  const bad = await call("POST", P, { origin: "ACADEMY", minimumFCFA: 10_000, maximumFCFA: 5000 });
  check(
    bad.status === 400 &&
      bad.error === "Barème invalide : le minimum doit être ≥ 1 et le maximum ≥ au minimum." &&
      !!bad.data?.fieldErrors?.maximumFCFA,
    "retraits : maximum < minimum refusé (400 + fieldErrors)",
    `${bad.status} ${bad.error}`,
  );
  const tiers = await call("POST", AMB, { tiers: [{ minFCFA: 100, ratePercent: 10 }], defaultAmbassadorRate: 12 });
  check(tiers.status === 400 && tiers.error === "Données invalides.", "commissions : premier seuil ≠ 0 refusé (400)");
  const fx = await call("POST", FIS, { validFrom: inDays(1), vatRate: 120, eurRateFCFA: 655.957, usdRateFCFA: -1 });
  check(
    fx.status === 400 && fx.error === "Barème invalide : TVA entre 0 et 100 %, taux de change positifs.",
    "fiscal : TVA hors bornes (400)",
  );

  // Jamais rétroactif (422).
  const past = await call("POST", ACA, { trainerPercent: 70, validFrom: "2025-06-01T00:00:00.000Z" });
  check(
    past.status === 422 && past.error === "Un barème ne peut pas prendre effet dans le passé.",
    "academy : début passé refusé (422)",
  );
  const pastTar = await call("POST", TAR, {
    planId: "pro_business",
    priceMonthlyFCFA: 1,
    priceYearlyFCFA: 1,
    trialDays: 0,
    validFrom: "2025-01-01",
  });
  check(
    pastTar.status === 422 && pastTar.error === "Un nouveau tarif ne peut pas commencer dans le passé.",
    "tarif : début passé refusé (422)",
  );
  const unknown = await call("POST", TAR, {
    planId: "inconnue",
    priceMonthlyFCFA: 1,
    priceYearlyFCFA: 1,
    trialDays: 0,
  });
  check(unknown.status === 404 && unknown.error === "Formule introuvable.", "tarif : formule inconnue (404)");

  // Publication « maintenant » (mêmes valeurs) : la précédente est fermée, la nouvelle est en vigueur.
  const now = await request("POST", PAR, {
    body: {
      tiers: [
        { minFCFA: 0, ratePercent: 10 },
        { minFCFA: 100_001, ratePercent: 12 },
        { minFCFA: 500_001, ratePercent: 15 },
        { minFCFA: 1_000_001, ratePercent: 20 },
      ],
    },
  });
  check(
    now.status === 201 && now.data?.bareme?.tiers?.length === 4 && !now.data.bareme.validTo,
    "partenaires : version publiée (201)",
    now.error,
  );
  const list = (await call("GET", PAR)).data?.baremes ?? [];
  check(
    list[0]?.id === now.data?.bareme?.id && list[1]?.validTo === now.data?.bareme?.validFrom,
    "ajout seul : l'ancienne version est fermée, rien n'est supprimé",
  );

  // Version future, puis une version qui commencerait avant elle : 409 (le barème a changé).
  const future = await call("POST", ACA, { trainerPercent: 75, validFrom: inDays(30) });
  check(
    future.status === 201 && future.data.bareme.trainerPercent === 75,
    "academy : version future publiée",
    future.error,
  );
  const conflict = await call("POST", ACA, { trainerPercent: 72, validFrom: inDays(10) });
  check(
    conflict.status === 409 && conflict.error === "Le barème a été modifié entre-temps. Rechargez la page.",
    "version avant la dernière publiée (409)",
  );
  const still = (await call("GET", ACA)).data?.baremes ?? [];
  check(
    still.find((b) => !b.validTo)?.trainerPercent === 75 &&
      still.find((b) => b.validTo === future.data?.bareme?.validFrom)?.trainerPercent === 70,
    "la part en vigueur reste 70 % jusqu'à la date future",
  );

  // Prix d'une formule : un tarif futur ne change pas le catalogue d'aujourd'hui.
  const tar = await call("POST", TAR, {
    planId: "pro_business",
    priceMonthlyFCFA: 30_000,
    priceYearlyFCFA: 300_000,
    trialDays: 14,
    validFrom: inDays(60),
  });
  check(tar.status === 201 && tar.data?.tariff?.planId === "pro_business", "tarif futur publié (201)", tar.error);
  const plans = await call("GET", "/api/v1/abonnements/formules");
  check(
    plans.data?.plans?.find((p) => p.id === "pro_business")?.priceMonthlyFCFA === 25000,
    "catalogue : le prix futur ne s'applique pas encore",
  );

  // « Voir comme » : écriture refusée.
  const viewAs = await call("POST", "/api/admin/view-as/usr-test-formateur-2"); // pose sat_consultation
  check(viewAs.ok, "« Voir comme » ouvert", viewAs.error);
  const ro = await call("POST", ACA, { trainerPercent: 70 });
  check(ro.status === 403, "session « Voir comme » : publication refusée (403)", `${ro.status}`);
  await login("771000009", "9999");
}
