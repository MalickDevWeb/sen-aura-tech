# Suites de tests du faux serveur, par sujet

Lancées à la fin de `npm run test:api`, par ordre alphabétique. Un fichier par sujet :

```js
// scripts/api-tests/paiements.mjs
export default async function ({ call, request, login, check }) {
  console.log("Paiements");
  await login("771000001", "4826"); // PIN du client modifié plus haut dans test-mock-api.mjs
  const r = await call("GET", "/api/v1/paiements/moyens");
  check(r.ok, "moyens de paiement lisibles", r.error);
}
```

- `call(method, path, body)` : appel direct au faux serveur (sans en-tête automatique).
- `request(method, path, options)` : appel par la couche API réelle (ajoute `Idempotency-Key`…).
- `login(téléphone, pin)` : vide le pot à cookies du faux serveur puis ouvre une session (cookie `sat_session` simulé,
  aucun jeton). Pour simuler un autre appareil : `exportCookieJar()` / `importCookieJar()` de
  `@/services/api/transport/mock/cookie-jar.ts`.
- `check(condition, libellé, détail)` : compte un échec si la condition est fausse.
