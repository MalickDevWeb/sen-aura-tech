// Visuels du site (api/contracts/v1/contenu.yaml) : remplacer, retirer (l'ancien visuel part dans les brouillons de la
// personne qui agit), brouillons personnels, restauration, membre délégué (contenu.visuels), suppression définitive
// (ADMIN seulement, code PIN ; 5 codes faux → 429 pendant 15 minutes).
const PUBLIC = "/api/v1/contenu/visuels";
const BASE = "/api/v1/contenu/admin/visuels";
const DRAFTS = `${BASE}/brouillons`;
const TEAM = "/api/v1/identite/admin/equipe";
const ADMIN = ["771000009", "9999"];
const MEMBER = ["771000012", "1111"];
const got = (r) => `${r.status} ${r.error ?? ""}`;
const A = "https://res.cloudinary.com/demo/image/upload/v1/sen_aura_tech_showcase/rejoindre-a.webp";
const B = "https://res.cloudinary.com/demo/image/upload/v1/sen_aura_tech_showcase/rejoindre-b.gif";

export default async function ({ call, login, check }) {
  console.log("Visuels du site : remplacement, brouillons, suppression définitive");
  const slots = async () => ((await call("GET", PUBLIC)).data?.visuals ?? []).map((v) => `${v.slot} ${v.url}`);
  const hero = `${BASE}/rejoindre.hero`;
  await login(...ADMIN);

  /* ---------- Remplacer, retirer : rien n'est perdu ---------- */
  const unknown = await call("PUT", `${BASE}/inconnu.slot`, { url: A });
  check(unknown.status === 400 && unknown.error === "Emplacement de visuel inconnu.", "emplacement inconnu : 400", got(unknown));
  const http = await call("PUT", hero, { url: "http://exemple.sn/a.png" });
  check(http.status === 400 && http.error === "Adresse du visuel invalide (https:// attendu).", "adresse non https : 400", got(http));
  const first = await call("PUT", hero, { url: A, alt: "L'équipe SEN AURA TECH" });
  check(first.ok && first.data.visual.url === A && !first.data.draft, "1er remplacement : visuel en place, pas de brouillon", got(first));
  check((await slots()).includes(`rejoindre.hero ${A}`), "lecture publique : visuel remplacé visible");
  const second = await call("PUT", hero, { url: B });
  check(
    second.ok && second.data.draft?.url === A && second.data.draft.reason === "REMPLACE",
    "2e remplacement : l'ancien visuel devient un brouillon REMPLACE",
    got(second),
  );
  const removed = await call("DELETE", hero);
  check(removed.ok && removed.data.draft.url === B && removed.data.draft.reason === "RETIRE", "retrait : brouillon RETIRE", got(removed));
  check(!(await slots()).some((s) => s.startsWith("rejoindre.hero ")), "retrait : le site revient au visuel par défaut");
  const again = await call("DELETE", hero);
  check(again.status === 404 && again.error === "Aucun visuel remplacé à cet emplacement.", "retrait sans remplacement : 404", got(again));

  const drafts = (await call("GET", DRAFTS)).data?.drafts ?? [];
  const draftA = drafts.find((x) => x.url === A);
  const draftB = drafts.find((x) => x.url === B);
  check(!!draftA && !!draftB && drafts.indexOf(draftB) < drafts.indexOf(draftA), "brouillons : les deux, plus récent d'abord");
  const back = await call("POST", `${DRAFTS}/${draftA?.id}/restauration`);
  check(back.ok && back.data.visual.url === A && !back.data.draft, "restauration : le brouillon revient en place", got(back));
  const left = ((await call("GET", DRAFTS)).data?.drafts ?? []).map((x) => x.id);
  check(!left.includes(draftA?.id) && left.includes(draftB?.id), "restauration : le brouillon quitte la liste");

  /* ---------- Droits : autre rôle, membre délégué, brouillon d'un autre ---------- */
  const grant = await call("POST", `${TEAM}/delegations`, { userId: "usr-test-equipe", roleId: "role-tpl-contenu" });
  const delegationId = grant.data?.delegation?.id;
  check(grant.status === 201, "délégation « Contenu du site » accordée au membre", got(grant));
  await login(...MEMBER);
  const memberPut = await call("PUT", `${BASE}/conseil.accompagnement`, { url: A });
  check(memberPut.ok && memberPut.data.visual.updatedBy === "usr-test-equipe", "membre délégué : remplacement accepté", got(memberPut));
  const memberSwap = await call("PUT", `${BASE}/conseil.accompagnement`, { url: B });
  const memberDraft = memberSwap.data?.draft;
  check(memberDraft?.authorId === "usr-test-equipe", "membre délégué : l'ancien visuel va dans SES brouillons", got(memberSwap));
  const mine = ((await call("GET", DRAFTS)).data?.drafts ?? []).map((x) => x.id);
  check(mine.includes(memberDraft?.id) && !mine.includes(draftB?.id), "brouillons : chacun ne voit que les siens");
  const steal = await call("POST", `${DRAFTS}/${draftB?.id}/restauration`);
  check(steal.status === 404 && steal.error === "Brouillon introuvable.", "restaurer le brouillon d'un autre : 404", got(steal));
  const memberPurge = await call("POST", `${DRAFTS}/${memberDraft?.id}/suppression-definitive`, { pin: "1111" });
  check(memberPurge.status === 403, "membre délégué : suppression définitive refusée (ressource réservée)", got(memberPurge));
  await login("771000002", "2222");
  const pro = await call("GET", DRAFTS);
  check(pro.status === 403 && pro.error === "Accès réservé à ce type de compte.", "prestataire : 403", got(pro));

  /* ---------- Suppression définitive : ADMIN + code PIN ---------- */
  await login(...ADMIN);
  const purge = (id, pin) => call("POST", `${DRAFTS}/${id}/suppression-definitive`, pin === undefined ? {} : { pin });
  const other = await purge(memberDraft?.id, "9999");
  check(other.status === 404, "supprimer le brouillon d'un autre : 404", got(other));
  const noPin = await purge(draftB?.id);
  check(noPin.status === 400 && noPin.error === "Saisissez votre code PIN pour confirmer la suppression définitive.", "sans code PIN : 400", got(noPin));
  const done = await purge(draftB?.id, "9999");
  check(done.ok && done.data.deleted === true, "code PIN juste : brouillon supprimé définitivement", got(done));
  const gone = ((await call("GET", DRAFTS)).data?.drafts ?? []).map((x) => x.id);
  check(!gone.includes(draftB?.id), "brouillon supprimé : absent de la liste");

  await call("DELETE", hero); // nouveau brouillon (RETIRE) pour tester le blocage
  const target = ((await call("GET", DRAFTS)).data?.drafts ?? [])[0]?.id;
  const wrong = [];
  for (let i = 0; i < 5; i++) wrong.push((await purge(target, "0000")).status);
  check(wrong.join(",") === "401,401,401,401,429", "5 codes faux : 4 × 401 puis 429", wrong.join(","));
  const locked = await purge(target, "9999");
  check(locked.status === 429 && locked.error === "Trop d'essais : réessayez dans 15 minutes.", "bloqué 15 min, même avec le bon code", got(locked));

  /* ---------- Remise en état ---------- */
  await call("DELETE", `${BASE}/conseil.accompagnement`);
  const end = await call("POST", `${TEAM}/delegations/${delegationId}/retrait`, {});
  check(end.ok, "délégation retirée", got(end));
}
