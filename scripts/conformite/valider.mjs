/**
 * Validateur de conformité : compare chaque réponse de l'API au contrat du backend (copie
 * `scripts/conformite/contrat-v1.json`, exportée par `api/outils/exporter_contrat_json.py`).
 * Vérifie : route connue (méthode + chemin), statut de succès, champs obligatoires présents, types, champs non
 * déclarés (décalage frontend / backend), messages d'erreur identiques au caractère près.
 */
import fs from "node:fs";

const SIMPLES = new Set([
  "string",
  "integer",
  "number",
  "boolean",
  "uuid",
  "date-time",
  "object",
  "SectionConfiguration",
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Erreurs communes à toutes les routes (gateway, droits d'équipe, consultation, limites). */
const COMMUNES = {
  401: ["Session expirée ou absente. Veuillez vous reconnecter."],
  403: [
    "Votre rôle ne permet pas cette action.",
    "Cet élément est hors du périmètre de votre rôle.",
    "Mode consultation : lecture seule, aucune modification n'est possible.",
    "Accès réservé à ce type de compte.",
    "Origine de la requête non autorisée.",
  ],
  429: null, // message libre (limite de débit)
  500: ["Une erreur est survenue. Réessayez plus tard."],
};

const motif = (message) =>
  new RegExp(
    "^" +
      message
        .split(/\{[^}]+\}/)
        .map((p) => p.replace(/[.*+?^$()|[\]\\]/g, "\\$&"))
        .join(".+") +
      "$",
  );
/** Chemin du contrat → motif : chaque paramètre (`:id` ou `{numero}`) vaut un segment. */
const chemin = (p) =>
  new RegExp(
    "^" +
      p
        .split(/:[A-Za-z_]+|\{[A-Za-z_]+\}/)
        .map((x) => x.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&"))
        .join("[^/]+") +
      "$",
  );

export function chargerContrat(fichier) {
  const c = JSON.parse(fs.readFileSync(fichier, "utf8"));
  const index = c.routes.map((r) => ({ ...r, motifs: r.chemins.map(chemin) }));
  // Le chemin le plus précis d'abord (« /orders/mine » avant « /orders/:id »)
  index.sort((a, b) => b.chemins[0].replace(/[:{][^/]+/g, "").length - a.chemins[0].replace(/[:{][^/]+/g, "").length);
  return { ...c, index };
}

export function trouverRoute(contrat, methode, url) {
  const p = url.split("?")[0];
  return contrat.index.find((r) => r.methode === methode && r.motifs.some((m) => m.test(p))) ?? null;
}

/** DTO d'un type, cherché d'abord dans le contexte courant (« contexte.Nom »), puis par son nom seul. */
function trouverDto(contrat, type, ctx) {
  const cle = contrat.dto[`${ctx}.${type}`] ? `${ctx}.${type}` : type;
  return { champs: contrat.dto[cle], ctx: contrat.dto_contexte?.[cle] ?? ctx };
}

/** Vérifie une valeur contre un type du contrat (dans le contexte `ctx`) ; ajoute les écarts dans `pb`. */
function verifierType(contrat, type, v, ou, pb, options, ctx) {
  if (type.startsWith("[")) {
    if (!Array.isArray(v)) return pb.push(`${ou} : tableau attendu`);
    return v.forEach((x, i) => verifierType(contrat, type.slice(1, -1), x, `${ou}[${i}]`, pb, options, ctx));
  }
  if (type === "string" && typeof v !== "string") return pb.push(`${ou} : texte attendu, reçu ${typeof v}`);
  if (type === "integer" && !Number.isInteger(v)) return pb.push(`${ou} : entier attendu, reçu ${JSON.stringify(v)}`);
  if (type === "number" && typeof v !== "number") return pb.push(`${ou} : nombre attendu`);
  if (type === "boolean" && typeof v !== "boolean") return pb.push(`${ou} : booléen attendu`);
  if (type === "uuid" && (typeof v !== "string" || (options.uuidStrict && !UUID.test(v))))
    return pb.push(`${ou} : identifiant ${options.uuidStrict ? "UUID " : ""}attendu, reçu ${JSON.stringify(v)}`);
  if (type === "date-time" && (typeof v !== "string" || Number.isNaN(Date.parse(v))))
    return pb.push(`${ou} : date ISO 8601 attendue, reçu ${JSON.stringify(v)}`);
  if ((type === "object" || type === "SectionConfiguration") && (typeof v !== "object" || Array.isArray(v)))
    return pb.push(`${ou} : objet attendu`);
  if (SIMPLES.has(type)) return;
  const dto = trouverDto(contrat, type, ctx);
  if (!dto.champs) return pb.push(`${ou} : type ${type} absent du contrat`);
  if (typeof v !== "object" || v === null || Array.isArray(v)) return pb.push(`${ou} : objet ${type} attendu`);
  verifierChamps(contrat, dto.champs, v, ou, pb, options, dto.ctx);
}

/** Champs déclarés (avec l'héritage « ...AutreDto », moins ses champs `sauf`) ; champs en trop = décalage. */
function aplatir(contrat, champs, ctx) {
  return champs.flatMap((c) => {
    if (!c.champ.startsWith("...")) return [c];
    const parent = trouverDto(contrat, c.type, ctx);
    return aplatir(contrat, parent.champs ?? [], parent.ctx).filter((h) => !(c.sauf ?? []).includes(h.champ));
  });
}

function verifierChamps(contrat, champs, objet, ou, pb, options, ctx) {
  const declares = aplatir(contrat, champs, ctx).filter((c) => !c.champ.includes("."));
  for (const c of declares) {
    const v = objet[c.champ];
    if (v === undefined) {
      if (c.obligatoire) pb.push(`${ou}.${c.champ} : champ obligatoire absent`);
      continue;
    }
    if (v === null) {
      if (c.obligatoire && !c.nul) pb.push(`${ou}.${c.champ} : null interdit`);
      continue;
    }
    verifierType(contrat, c.type, v, `${ou}.${c.champ}`, pb, options, ctx);
  }
  const connus = new Set(declares.map((c) => c.champ).concat("success"));
  for (const k of Object.keys(objet)) if (!connus.has(k)) pb.push(`${ou}.${k} : champ non déclaré au contrat`);
}

/** Écarts d'une réponse (tableau vide = conforme). */
export function valider(contrat, route, status, corps, options = {}) {
  const pb = [];
  if (status >= 200 && status < 300 && corps?.success !== false) {
    // Renvoi idempotent documenté au contrat (« 200 { …, duplicate: true } » d'une création en 201) : conforme.
    const renvoi = route.statut === 201 && status === 200 && corps?.duplicate === true;
    if (status !== route.statut && !renvoi) pb.push(`statut ${status}, attendu ${route.statut}`);
    if (corps === null || typeof corps !== "object") return [...pb, "corps JSON attendu"];
    if (corps.success !== true) pb.push("« success: true » absent");
    verifierChamps(contrat, route.sortie, corps, "réponse", pb, options, route.contexte);
    return pb;
  }
  const message = corps?.error;
  if (corps?.success !== false) pb.push("« success: false » absent sur une erreur");
  if (typeof message !== "string" || !message) return [...pb, `erreur ${status} sans message`];
  const permis = route.erreurs.filter((e) => e.http === status).map((e) => e.message);
  const communs = COMMUNES[status];
  if (communs === null) return pb;
  const champsEnErreur = Object.values(corps?.fieldErrors ?? {});
  if (status === 400 && champsEnErreur.includes(message)) return pb; // validation : premier message de fieldErrors
  if (![...permis, ...(communs ?? [])].some((m) => motif(m).test(message)))
    pb.push(
      `erreur ${status} « ${message} » absente du contrat (${permis.length ? "attendu : « " + permis.join(" » / « ") + " »" : "aucune erreur " + status + " déclarée"})`,
    );
  return pb;
}
