/**
 * Parcours « compte » : un visiteur vérifie que son numéro est libre, s'inscrit (session ouverte), retrouve sa
 * session après « rechargement », modifie son compte, change son PIN, se déconnecte et se reconnecte.
 * Uniquement par les fonctions que l'interface appelle (authApi, accountApi).
 */
import { randomInt } from "node:crypto";

export default async function ({ jiti, call, check, deconnecter, telephone, etat }) {
  const { authApi } = await jiti.import("@/services/api/endpoints/auth.ts");
  const { accountApi } = await jiti.import("@/services/api/endpoints/account.ts");

  deconnecter();
  const phone = telephone();
  const pin = "4807";
  const libre = await authApi.checkUniqueness(phone);
  check(libre.ok && libre.data?.available === true, "numéro libre avant inscription", libre.error);

  const inscrit = await authApi.register({ fullName: "Recette Visiteur", phone, pin, role: "CLIENT", region: "Dakar" });
  check(inscrit.ok, "inscription d'un visiteur (session ouverte)", `${inscrit.status} ${inscrit.error}`);
  const pris = await authApi.checkUniqueness(phone);
  check(pris.ok && pris.data?.isPhoneTaken === true, "numéro pris après inscription", pris.error);
  deconnecter(); // autre appareil, sans session : sinon l'inscription vaut « synchronisation » (200, mode hérité)
  const doublon = await authApi.register({ fullName: "Recette Doublon", phone, pin, role: "CLIENT", region: "Dakar" });
  check(doublon.status === 409, "même numéro : refusé (409)", `${doublon.status} ${doublon.error}`);

  check((await authApi.verifyPin(phone, pin)).ok, "connexion après inscription");
  const session = await authApi.restoreSession();
  check(
    session.ok && session.data?.account?.phone?.replace(/\D/g, "").endsWith(phone),
    "session retrouvée",
    session.error,
  );

  const modifie = await accountApi.updateMe({ region: "Thiès", email: `recette.${phone}@exemple.sn` });
  check(modifie.ok, "modifier son compte (région, e-mail)", `${modifie.status} ${modifie.error}`);

  let nouveauPin;
  do nouveauPin = String(randomInt(1000, 10000));
  while (new Set(nouveauPin).size < 3 || nouveauPin === pin);
  const changePin = await authApi.updatePin(pin, nouveauPin);
  check(changePin.ok, "changer son PIN", `${changePin.status} ${changePin.error}`);

  const sortie = await authApi.logout();
  check(sortie.ok, "déconnexion", sortie.error);
  const apres = await call("GET", "/api/v1/identite/sessions/courante");
  check(apres.status === 401, "plus de session après déconnexion (401)", apres.status);

  const ancien = await authApi.verifyPin(phone, pin);
  check(ancien.status === 401, "ancien PIN refusé (401)", `${ancien.status} ${ancien.error}`);
  const reconnecte = await authApi.verifyPin(phone, nouveauPin);
  check(reconnecte.ok, "reconnexion avec le nouveau PIN", reconnecte.error);
  etat.visiteur = { phone, pin: nouveauPin, id: reconnecte.data?.account?.id };
}
