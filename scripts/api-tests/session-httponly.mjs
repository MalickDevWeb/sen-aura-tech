/**
 * Session « httpOnly pur » (contrat identité) : le serveur pose ses cookies httpOnly `sat_session` / `sat_consultation`,
 * le navigateur ne reçoit, ne garde et n'envoie aucun jeton. Le faux serveur simule ces cookies dans son pot
 * (transport/mock/cookie-jar.ts) ; un « appareil » = un pot (exportCookieJar / importCookieJar).
 *  - aucune réponse ne contient de jeton ; un en-tête Authorization n'ouvre rien ;
 *  - GET /api/auth/session : { account, activeProfile, readOnly, impersonatedBy, expiresAt } ;
 *  - révocation (sessionVersion) : PIN changé (session courante gardée, autres appareils refusés), suspension,
 *    changement de rôle, PIN réinitialisé par l'admin ;
 *  - déconnexion : les deux cookies effacés ; « Voir comme » : démarrer / terminer, priorité et expiration.
 */
const EXPIRED = "Session expirée ou absente. Veuillez vous reconnecter.";
const NO_SESSION = "Aucune session active.";

export default async function ({ call, login, check, jiti }) {
  console.log("Session httpOnly (cookies, révocation, Voir comme)");
  const jar = await jiti.import("@/services/api/transport/mock/cookie-jar.ts");
  const { mockTransport } = await jiti.import("@/services/api/transport/mock/index.ts");
  const cookies = () => Object.keys(JSON.parse(jar.exportCookieJar())).sort().join(",");
  const refused = async (label) => {
    const r = await call("GET", "/api/profiles");
    check(
      r.status === 401 && r.error === EXPIRED,
      `${label} : route connectée refusée (401)`,
      `${r.status} ${r.error}`,
    );
    const s = await call("GET", "/api/auth/session");
    check(s.status === 401 && s.error === NO_SESSION, `${label} : « Aucune session active. » (401)`, `${s.status}`);
  };
  const register = async (phone, fullName) => {
    jar.clearCookieJar();
    const r = await call("POST", "/api/db/users/sync", { user: { fullName, phone, role: "CLIENT" }, pin: "4826" });
    check(r.status === 201 && !("token" in r.data), `inscription ${fullName} : 201 sans jeton`, r.error);
    return r.data?.account;
  };

  // Connexion : cookie sat_session posé, aucun jeton ; session complète.
  jar.clearCookieJar();
  const pin = await call("POST", "/api/auth/verify-pin", { phone: "771000003", pin: "3333" });
  check(pin.ok && !("token" in pin.data) && !!pin.data.account, "connexion : compte rendu, aucun jeton", pin.error);
  check(cookies() === "sat_session", "connexion : cookie sat_session posé", cookies());
  const s = (await call("GET", "/api/auth/session")).data;
  check(
    s?.account?.id === "usr-test-vendeur-1" &&
      s.readOnly === false &&
      s.impersonatedBy === null &&
      Date.parse(s.expiresAt) > Date.now() + 6 * 86_400_000 &&
      !("token" in s),
    "session : { account, activeProfile, readOnly: false, impersonatedBy: null, expiresAt ≈ 7 j }, sans jeton",
    JSON.stringify(s),
  );

  // Bascule de profil : sat_session remplacé, aucun jeton, la session relue garde le profil.
  const sw = await call("POST", "/api/profiles/CLIENT/switch");
  check(
    sw.ok && sw.data.activeProfile === "CLIENT" && !("token" in sw.data),
    "bascule de profil : sans jeton",
    sw.error,
  );
  check((await call("GET", "/api/auth/session")).data?.activeProfile === "CLIENT", "bascule : session relue en CLIENT");
  await call("POST", "/api/profiles/VENDEUR/switch");

  // Un jeton envoyé par le navigateur n'ouvre rien : seule compte la session des cookies.
  jar.clearCookieJar();
  const forged = await mockTransport.request({
    method: "GET",
    path: "/api/profiles",
    headers: { Authorization: "Bearer eyJhbGciOiJub25lIn0.eyJzdWIiOiJ1c3ItdGVzdC1hZG1pbiJ9.mock" },
  });
  check(forged.status === 401, "en-tête Authorization ignoré (401 sans cookie)", `${forged.status}`);

  // Changement de PIN : appareil courant gardé, autres appareils déconnectés.
  const pinUser = await register("778880001", "Test Pin Appareils");
  const deviceA = jar.exportCookieJar();
  jar.clearCookieJar();
  await login("778880001", "4826"); // appareil B
  const upd = await call("POST", "/api/auth/update-pin", { currentPin: "4826", newPin: "5937" });
  check(upd.ok, "PIN changé depuis l'appareil B", upd.error);
  check((await call("GET", "/api/profiles")).ok, "PIN changé : la session de l'appareil B reste valable");
  check(
    (await call("GET", "/api/auth/session")).data?.account?.id === pinUser?.id,
    "PIN changé : l'appareil B reste connecté (cookie réémis)",
  );
  const deviceB = jar.exportCookieJar();
  jar.importCookieJar(deviceA);
  await refused("PIN changé : ancienne session de l'appareil A");
  jar.importCookieJar(deviceB);
  check((await call("GET", "/api/profiles")).ok, "appareil B toujours connecté après le refus de l'appareil A");

  // Suspension par l'admin : session refusée, même après réactivation.
  const suspended = await register("778880002", "Test Suspension");
  const suspendedDevice = jar.exportCookieJar();
  await login("771000009", "9999");
  const susp = await call("PUT", "/api/admin/users/778880002/status", { status: "SUSPENDED" });
  check(susp.ok, "admin : compte suspendu", susp.error);
  jar.importCookieJar(suspendedDevice);
  await refused("compte suspendu");
  await login("771000009", "9999");
  await call("PUT", "/api/admin/users/778880002/status", { status: "ACTIVE" });
  jar.importCookieJar(suspendedDevice);
  await refused("compte réactivé : l'ancienne session reste fermée");

  // Changement de rôle, puis PIN réinitialisé par l'admin : sessions fermées.
  await login("778880002", "4826");
  const roleDevice = jar.exportCookieJar();
  await login("771000009", "9999");
  const role = await call("PUT", `/api/admin/users/${suspended?.id}`, { role: "AMBASSADOR" });
  check(role.ok, "admin : rôle changé", role.error);
  jar.importCookieJar(roleDevice);
  await refused("rôle changé par l'admin");
  await login("778880002", "4826");
  const resetDevice = jar.exportCookieJar();
  await login("771000009", "9999");
  check((await call("POST", "/api/admin/users/reset-pin", { phone: "778880002" })).ok, "admin : PIN réinitialisé");
  jar.importCookieJar(resetDevice);
  await refused("PIN réinitialisé par l'admin");

  // « Voir comme » : démarrer pose sat_consultation (prioritaire), sat_session de l'admin inchangé.
  await login("771000009", "9999");
  const adminCookie = JSON.parse(jar.exportCookieJar()).sat_session?.value;
  const start = await call("POST", "/api/admin/view-as/usr-test-vendeur-1");
  check(start.ok && !("token" in start.data) && start.data.readOnly === true, "Voir comme : démarré, sans jeton");
  check(cookies() === "sat_consultation,sat_session", "Voir comme : sat_consultation posé à côté de sat_session");
  check(JSON.parse(jar.exportCookieJar()).sat_session?.value === adminCookie, "Voir comme : sat_session inchangé");
  const viewed = (await call("GET", "/api/auth/session")).data;
  check(
    viewed?.account?.id === "usr-test-vendeur-1" &&
      viewed.readOnly === true &&
      viewed.impersonatedBy === "usr-test-admin" &&
      Date.parse(viewed.expiresAt) <= Date.now() + 15 * 60_000,
    "Voir comme : la session relue est la consultation (lecture seule, 15 min)",
    JSON.stringify(viewed),
  );
  check(
    (await call("POST", "/api/auth/update-pin", { currentPin: "3333", newPin: "5937" })).status === 403,
    "Voir comme : écriture refusée (403)",
  );
  const stop = await call("POST", "/api/admin/view-as/stop");
  check(
    stop.ok && stop.data.account?.id === "usr-test-admin" && !("token" in stop.data),
    "Voir comme terminé : compte admin, sans jeton",
  );
  check(cookies() === "sat_session", "Voir comme terminé : sat_consultation effacé, sat_session gardé");
  const back = (await call("GET", "/api/auth/session")).data;
  check(back?.account?.id === "usr-test-admin" && back.readOnly === false, "Voir comme terminé : session admin rendue");

  // Consultation expirée : sat_session de l'admin reprend.
  await call("POST", "/api/admin/view-as/usr-test-vendeur-1");
  const raw = JSON.parse(jar.exportCookieJar());
  raw.sat_consultation.expiresAt = Date.now() - 1000;
  jar.importCookieJar(JSON.stringify(raw));
  const after = (await call("GET", "/api/auth/session")).data;
  check(
    after?.account?.id === "usr-test-admin" && after.readOnly === false,
    "consultation expirée : session admin reprend",
  );

  // Déconnexion pendant une consultation : les deux cookies effacés.
  await call("POST", "/api/admin/view-as/usr-test-vendeur-1");
  const out = await call("POST", "/api/auth/logout");
  check(out.ok && cookies() === "", "déconnexion : sat_session ET sat_consultation effacés", cookies());
  check((await call("GET", "/api/auth/session")).status === 401, "déconnexion : plus de session (401)");

  // Nouvelle connexion pendant une consultation : la consultation est effacée.
  await login("771000009", "9999");
  await call("POST", "/api/admin/view-as/usr-test-vendeur-1");
  await call("POST", "/api/auth/verify-pin", { phone: "771000009", pin: "9999" });
  check(cookies() === "sat_session", "nouvelle connexion : consultation effacée", cookies());

  // Sessions de l'admin révoquées pendant une consultation : la consultation s'arrête aussi.
  const { db } = await jiti.import("@/services/api/transport/mock/db.ts");
  await call("POST", "/api/admin/view-as/usr-test-vendeur-1");
  const admin = db().users.find((u) => u.id === "usr-test-admin");
  admin.sessionVersion = (admin.sessionVersion ?? 0) + 1;
  const revoked = await call("GET", "/api/auth/session");
  check(
    revoked.status === 401 && cookies() === "",
    "admin révoqué : consultation et session admin refusées, cookies effacés",
    `${revoked.status} ${cookies()}`,
  );

  // Couche API : plus aucun jeton exposé au JavaScript.
  const api = await jiti.import("@/services/api/index.ts");
  check(
    !["getAuthToken", "setAuthToken", "decodeTokenPayload"].some((k) => k in api),
    "@/services/api n'exporte plus aucun accès à un jeton",
  );
}
