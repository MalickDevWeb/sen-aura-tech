/**
 * Surveillant de conformité : enveloppe `transport.request` pour valider CHAQUE réponse contre le contrat du
 * backend (voir ./valider.mjs). Les écarts sont regroupés par route et par message (indices de tableau effacés),
 * la couverture compte les routes du contrat réellement appelées.
 */
import { fileURLToPath } from "node:url";
import { chargerContrat, trouverRoute, valider } from "./valider.mjs";

export const FICHIER_CONTRAT = fileURLToPath(new URL("./contrat-v1.json", import.meta.url));

export function surveiller(transport, options = {}) {
  const contrat = chargerContrat(FICHIER_CONTRAT);
  const vues = new Set();
  const ecarts = new Map();
  const noter = (cle, message, exemple) => {
    const k = `${cle} — ${message}`;
    const e = ecarts.get(k) ?? { cle, message, fois: 0, exemple };
    e.fois++;
    ecarts.set(k, e);
  };
  const origine = transport.request.bind(transport);
  transport.request = async (req) => {
    const res = await origine(req);
    if (res.status === 0) return res; // réseau : pas une réponse du serveur
    const route = trouverRoute(contrat, req.method, req.path);
    if (!route) {
      noter(`${req.method} ${req.path.split("?")[0]}`, "route absente du contrat", res.status);
      return res;
    }
    vues.add(route.id);
    for (const pb of valider(contrat, route, res.status, res.data, options))
      noter(route.id, pb.replace(/\[\d+\]/g, "[]"), `${req.method} ${req.path} → ${res.status}`);
    return res;
  };
  return {
    contrat,
    ecarts: () => [...ecarts.values()],
    /** Affiche couverture et écarts ; rend le nombre d'écarts. */
    rapport({ details = true } = {}) {
      const total = contrat.routes.length;
      const manquantes = contrat.routes.filter((r) => !vues.has(r.id)).map((r) => r.id);
      console.log(`\nConformité au contrat ${contrat.version} (empreinte ${contrat.empreinte})`);
      console.log(`  couverture : ${vues.size} / ${total} routes appelées`);
      if (details && manquantes.length && process.env.CONFORMITE_DETAILS)
        console.log(`  non appelées : ${manquantes.join(", ")}`);
      const liste = [...ecarts.values()].sort((a, b) => a.cle.localeCompare(b.cle));
      const routes = new Set(liste.map((e) => e.cle));
      console.log(
        liste.length ? `  ${liste.length} écarts sur ${routes.size} routes :` : "  aucun écart avec le contrat",
      );
      if (details) for (const e of liste) console.log(`  ÉCART  ${e.cle} : ${e.message} (${e.exemple})`);
      return liste.length;
    },
  };
}
