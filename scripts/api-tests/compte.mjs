/** « Mon compte » : PATCH /api/v1/identite/comptes/moi (nom, e-mail, région du titulaire de la session). */
const ME = "/api/v1/identite/comptes/moi";

export default async function ({ call, login, check, jiti }) {
  console.log("Mon compte");
  // Déconnexion = pot à cookies du faux serveur vidé (sat_session et sat_consultation).
  const { clearCookieJar } = await jiti.import("@/services/api/transport/mock/cookie-jar.ts");
  const { accountApi } = await jiti.import("@/services/api/endpoints/account.ts");
  const logout = () => {
    clearCookieJar();
  };

  logout();
  check((await call("PATCH", ME, { region: "Thiès" })).status === 401, "sans session : refusé (401)");

  // Formateur B (Cheikh Ba) : valeurs d'origine remises à la fin
  await login("771000006", "6666");
  const origin = { fullName: "Cheikh Ba", email: "cheikh.ba@test.senauratech.sn", region: "Saint-Louis" };

  const empty = await call("PATCH", ME, {});
  check(empty.status === 400 && empty.error === "Aucune modification demandée.", "corps vide (400)", empty.error);
  const html = await call("PATCH", ME, { fullName: "<script>alert(1)</script>" });
  check(html.status === 400 && !!html.data?.fieldErrors?.fullName, "nom avec du HTML : refusé (400 + fieldErrors)");
  const badMail = await call("PATCH", ME, { email: "pas-un-email" });
  check(badMail.status === 400 && badMail.error === "Adresse e-mail invalide.", "e-mail invalide (400)");
  const taken = await call("PATCH", ME, { email: "Aminata.Sy@test.senauratech.sn" });
  check(
    taken.status === 409 && taken.error === "Cette adresse email est déjà enregistrée sur un autre compte.",
    "e-mail d'un autre compte : refusé (409)",
    `${taken.status} ${taken.error}`,
  );
  const ignored = await call("PATCH", ME, { region: "Thiès", role: "ADMIN", phone: "770000000", id: "usr-test-admin" });
  check(
    ignored.ok && ignored.data.user.role === "FORMATEUR" && ignored.data.user.id === "usr-test-formateur-2",
    "rôle, téléphone et identifiant envoyés : ignorés (toujours son propre compte)",
    ignored.error,
  );

  // Par la couche API réelle (endpoint + mappeur)
  const saved = await accountApi.updateMe({
    fullName: "  Cheikh   Ahmadou Ba ",
    email: "Cheikh.AB@Test.sn",
    region: "Dakar",
  });
  check(
    saved.ok &&
      saved.data.user.fullName === "Cheikh Ahmadou Ba" &&
      saved.data.user.email === "cheikh.ab@test.sn" &&
      saved.data.user.region === "Dakar",
    "nom, e-mail et région enregistrés (nettoyés, e-mail en minuscules)",
    saved.error,
  );
  const session = await call("GET", "/api/auth/session");
  check(session.data?.account?.fullName === "Cheikh Ahmadou Ba", "la session rechargée reprend le nouveau nom");
  const keepMail = await call("PATCH", ME, { email: "", region: "Thiès" });
  check(keepMail.ok && keepMail.data.user.email === "cheikh.ab@test.sn", "e-mail vide : inchangé", keepMail.error);

  // « Voir comme » (lecture seule) : écriture refusée
  await login("771000009", "9999");
  const log = await call("GET", "/api/admin/audit-log?action=USER_UPDATED");
  check(
    log.data?.entries?.some((e) => e.targetId === "usr-test-formateur-2" && /fullName/.test(e.details ?? "")),
    "action journalisée USER_UPDATED (champs modifiés)",
  );
  const viewAs = await call("POST", "/api/admin/view-as/usr-test-formateur-2"); // pose sat_consultation
  check(viewAs.ok, "« Voir comme » ouvert", viewAs.error);
  const readOnly = await call("PATCH", ME, { region: "Kaolack" });
  check(readOnly.status === 403, "session « Voir comme » : refusée (403)", `${readOnly.status}`);

  await login("771000006", "6666");
  const restored = await call("PATCH", ME, origin);
  check(restored.ok && restored.data.user.fullName === origin.fullName, "valeurs d'origine remises", restored.error);
}
