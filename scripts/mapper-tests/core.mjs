/** Règles de lecture communes (mappers/core.ts). */
import { check, jiti, same } from "./_harness.mjs";

const { f, mapper, mapped, shape, snakeCase } = await jiti.import("@/services/api/mappers/core.ts");

check(
  snakeCase("priceFCFA") === "price_fcfa" &&
    snakeCase("lineTotalFCFA") === "line_total_fcfa" &&
    snakeCase("createdAt") === "created_at",
  "noms snake_case (priceFCFA → price_fcfa)",
);

const m = mapper({
  id: f.str(),
  n: f.num(),
  on: f.bool(),
  opt: f.optStr(),
  when: f.date(),
  tags: f.strList(),
  st: f.oneOf(["A", "B"], "A"),
});
check(
  same(m({ id: 12, n: "350 000", on: "true", when: 1767225600, tags: ["x", 2, null, {}], st: "b" }), {
    id: "12",
    n: 350000,
    on: true,
    when: "2026-01-01T00:00:00.000Z",
    tags: ["x", "2"],
    st: "B",
  }),
  "texte / nombre / booléen / epoch / liste / casse du statut",
);
check(
  same(m(null), { id: "", n: 0, on: false, when: "", tags: [], st: "A" }),
  "réponse vide → valeurs par défaut, pas d'erreur",
);
check(!("opt" in m({ opt: null })), "null sur un champ optionnel → champ absent");
check(m({ st: "INCONNU" }).st === "A", "statut inconnu → état neutre");
check(m({ n: "abc" }).n === 0 && m({ n: Infinity }).n === 0, "nombre illisible → 0");
check(m({ when: "2026-12-06" }).when === "2026-12-06", "date AAAA-MM-JJ conservée telle quelle");
const alias = mapper({ name: f.str().from("title") });
check(
  alias({ title: "PC" }).name === "PC" && alias({ name: "A", title: "B" }).name === "A",
  "alias (title → name), le nom du contrat gagne",
);

const okRes = await mapped(
  Promise.resolve({ ok: true, status: 200, data: { items: [{ id: 1 }, "x", null] }, error: null }),
  shape({ items: f.list(mapper({ id: f.str() })) }),
);
check(same(okRes.data, { items: [{ id: "1" }] }), "liste : éléments illisibles écartés");
const errRes = await mapped(
  Promise.resolve({ ok: false, status: 400, data: { fieldErrors: { phone: "Numéro invalide" } }, error: "Invalide" }),
  shape({ items: f.list(m) }),
);
check(
  errRes.ok === false && errRes.data.fieldErrors.phone === "Numéro invalide",
  "échec : message et fieldErrors transmis tels quels",
);
const boom = await mapped(Promise.resolve({ ok: true, status: 200, data: {}, error: null }), () => {
  throw new Error("x");
});
check(boom.ok === false && /illisible/.test(boom.error), "réponse impossible à lire → échec propre");

const pay = mapper({ method: f.knownOrRaw(["wave", "orange_money"], "wave"), n: f.orNull(f.optNum()) });
check(
  pay({ method: "WAVE" }).method === "wave" &&
    pay({ method: "Free Money" }).method === "Free Money" &&
    pay({}).method === "wave",
  "moyen de paiement : casse corrigée, valeur inconnue gardée, vide → défaut",
);
check(pay({}).n === null && pay({ n: "12" }).n === 12, "orNull : absent → null, nombre en texte lu");
