/**
 * Parcours « coque » : la session de l'interface (store) relue chez le vrai serveur, sans aucun jeton côté
 * JavaScript, puis « Voir comme » (consultation en lecture seule de l'espace d'un compte), rechargement de la page
 * pendant la consultation, retour à la session admin, déconnexion.
 */
export default async function ({ jiti, check, comptes, deconnecter }) {
  globalThis.location ??= { assign: () => {}, search: "", pathname: "/" };
  globalThis.open ??= () => null;
  const shell = await jiti.import("@/shared/shell/index.ts");
  const { store } = await jiti.import("@/shared/state/store.ts");
  const { authApi } = await jiti.import("@/services/api/endpoints/auth.ts");
  const { getSessionContext } = await jiti.import("@/services/api/transport/session-context.ts");
  const admin = comptes.ADMIN;
  const cible = comptes.VENDEUR;

  deconnecter();
  const signIn = await authApi.verifyPin(admin.phone, admin.pin);
  check(signIn.ok && !("token" in (signIn.data ?? {})), "connexion admin : aucun jeton reçu", signIn.error);
  if (!signIn.ok) return;
  await store.applyFromAccount(signIn.data.account);
  check(!("getAuthToken" in store) && !("setAuthToken" in store), "le store n'a aucun accès à un jeton");
  check(getSessionContext().accountId === admin.id, "transport : compte de la session connu, sans jeton");

  const started = await shell.viewAsActions.start(cible.id, { tab: "users" });
  check(
    started.ok && store.viewAs?.targetId === cible.id && store.readOnlySession,
    "Voir comme : état relu par /api/auth/session (consultation, lecture seule)",
    started.error,
  );
  check(getSessionContext().readOnly === true, "transport : lecture seule connue (bandeau de refus)");
  check(!store.adminAside || !("token" in store.adminAside), "Voir comme : aucun jeton admin gardé de côté");

  store.isLoggedIn = false; // rechargement de la page : seul le cookie du serveur reste
  check((await store.restoreSession()) && store.viewAs?.targetId === cible.id, "rechargement : consultation reprise");

  await shell.viewAsActions.stop();
  check(
    !store.viewAs && !store.readOnlySession && store.currentUser.id === admin.id && store.baseRole() === "ADMIN",
    "Voir comme terminé : session admin relue chez le serveur",
  );
  check(store.takeAdminReturn()?.tab === "users", "Voir comme terminé : retour à l'onglet admin d'origine");

  store.logout();
  // La déconnexion est envoyée sans attente par le store : on attend sa réponse avant de relire la session.
  for (let i = 0; i < 20 && getSessionContext().accountId !== null; i++) await new Promise((r) => setTimeout(r, 200));
  await new Promise((r) => setTimeout(r, 800));
  check(
    !(await authApi.restoreSession()).ok && getSessionContext().accountId === null,
    "déconnexion : plus de session",
  );
}
