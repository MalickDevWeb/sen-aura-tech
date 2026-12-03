/** Assistant IA en mode démo : réponses simulées par sujet, limite de débit. */
import type { PoleType } from "../../../../contract/types";
import { aiChatSchema, type AiChatResponseDTO } from "../../../../contract/domains/quotes";
import { audit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { parse } from "./shared";

/* ------------------------------------------------------------------ */
/* Assistant IA (mode démo)                                            */
/* ------------------------------------------------------------------ */

const DEMO_TAG = "_Mode démo : réponse simulée, aucun modèle d'IA n'est appelé. Les montants sont indicatifs._";
const CTA =
  "👉 Cliquez sur **« Demander un devis »** sous cette réponse : votre besoin sera pré-rempli et nos équipes vous répondent sous 24 h ouvrées (étude gratuite).";

interface AiTopic {
  test: RegExp;
  pole: PoleType;
  title: string;
  answer: string;
}

const AI_TOPICS: AiTopic[] = [
  {
    test: /(application|appli|app\b|mobile|e-?commerce|site|web|logiciel|erp|wave|orange money|paiement)/i,
    pole: "SOLUTIONS_NUMERIQUES",
    title: "Application web / mobile sur mesure",
    answer:
      "Pour une **application ou un site** avec nos équipes Solutions numériques, voici des ordres de grandeur :\n" +
      "- Site vitrine (5 à 8 pages, bouton WhatsApp) : **350 000 à 600 000 FCFA**, 2 à 4 semaines.\n" +
      "- Boutique e-commerce avec paiement **Wave / Orange Money** : **900 000 à 2 500 000 FCFA**, 4 à 8 semaines.\n" +
      "- Application mobile Android + iOS : **à partir de 2 500 000 FCFA** selon les fonctionnalités.\n" +
      "Inclus : maquettes UI/UX, hébergement sécurisé la 1re année, formation de vos équipes. Option maintenance 12 mois.",
  },
  {
    test: /(solaire|panneau|photovolta|kva|onduleur|batterie|énergie|energie|coupure)/i,
    pole: "INFRASTRUCTURES_TECHNIQUES",
    title: "Installation solaire photovoltaïque",
    answer:
      "Pour une **installation solaire**, nous dimensionnons d'abord vos besoins (appareils, heures d'usage, coupures Senelec) :\n" +
      "- Kit maison 1,5 à 3 kVA (éclairage, TV, frigo) : **1 200 000 à 2 800 000 FCFA** posé.\n" +
      "- Commerce / bureau 5 à 10 kVA avec batteries lithium : **sur étude**, souvent 4 à 9 M FCFA.\n" +
      "Une visite technique gratuite est organisée à Dakar, Thiès, Mbour et Saint-Louis ; ailleurs sur rendez-vous.",
  },
  {
    test: /(caméra|camera|vidéosurveillance|videosurveillance|cctv|alarme|sécurité du local|surveillance)/i,
    pole: "INFRASTRUCTURES_TECHNIQUES",
    title: "Vidéosurveillance",
    answer:
      "Pour la **vidéosurveillance** d'un commerce ou d'une maison :\n" +
      "- Kit 4 caméras IP + enregistreur + accès smartphone : **350 000 à 550 000 FCFA** installé.\n" +
      "- 8 caméras et plus, multi-sites : **sur étude**.\n" +
      "Nos techniciens interviennent sous 5 jours ouvrés ; garantie matériel 12 mois.",
  },
  {
    test: /(réseau|reseau|wi-?fi|fibre|câblage|cablage|baie|internet)/i,
    pole: "INFRASTRUCTURES_TECHNIQUES",
    title: "Réseau, Wi-Fi & câblage",
    answer:
      "Pour un **réseau d'entreprise** (câblage, baie de brassage, Wi-Fi professionnel) :\n" +
      "- Petit bureau (5 à 10 postes) : **300 000 à 700 000 FCFA**.\n" +
      "- Hôtel, école ou multi-étages : **sur étude**, avec plan de couverture Wi-Fi.\n" +
      "Nous livrons la documentation du réseau et un accès de supervision.",
  },
  {
    test: /(formation|former|cours|academy|certif|apprendre|bootcamp|\bia\b|intelligence artificielle|cloud)/i,
    pole: "ACADEMY",
    title: "Formation certifiante",
    answer:
      "SEN AURA **Academy** propose des formations certifiantes, en ligne ou sur site :\n" +
      "- Développement web Full-Stack, IA & automatisation, Cloud, réseaux & cybersécurité.\n" +
      "- Formats : bootcamps intensifs, parcours à votre rythme, ou **formation entreprise sur mesure** pour vos équipes.\n" +
      "Chaque parcours délivre un certificat vérifiable en ligne. Consultez l'onglet Academy ou demandez un programme sur mesure.",
  },
  {
    test: /(plomb|électric|electric|technicien|artisan|prestataire|dépann|depann|climatis|mécanique|mecanique|réparer|reparer)/i,
    pole: "MARKETPLACE",
    title: "Intervention d'un professionnel vérifié",
    answer:
      "Notre **Marketplace** met en relation avec des professionnels vérifiés (électriciens, plombiers, climatisation, informatique…) :\n" +
      "- Profils contrôlés, avis clients, tarifs horaires affichés.\n" +
      "- Réservation en ligne, intervention express possible en moins de 4 h à Dakar.\n" +
      "Vous pouvez réserver directement depuis l'onglet Marketplace, ou demander un devis pour un chantier plus important.",
  },
  {
    test: /(audit|cyber|pentest|conseil|schéma directeur|transformation digitale|stratégie)/i,
    pole: "CONSEIL",
    title: "Audit & conseil IT",
    answer:
      "Notre pôle **Conseil** accompagne PME, ONG et administrations :\n" +
      "- Audit de sécurité informatique (réseau, postes, sauvegardes) : à partir de **600 000 FCFA**.\n" +
      "- Schéma directeur IT, assistance à maîtrise d'ouvrage, transformation digitale.\n" +
      "Livrable : rapport détaillé, plan d'action priorisé et restitution à la direction.",
  },
  {
    test: /(matériel|materiel|ordinateur|laptop|imprimante|boutique|acheter|équipement|equipement)/i,
    pole: "BOUTIQUE",
    title: "Matériel & équipements pro",
    answer:
      "La **Boutique** SEN AURA TECH propose du matériel informatique, solaire et de sécurité (vendeurs vérifiés) :\n" +
      "- Livraison partout au Sénégal, paiement Wave / Orange Money.\n" +
      "- Pour une commande groupée (école, entreprise), demandez un devis : tarifs dégressifs et installation possible.",
  },
];

function demoAiAnswer(message: string): AiChatResponseDTO {
  const docMatch = /--- Document : (.+?) ---\n([\s\S]*)$/.exec(message);
  if (docMatch) {
    const name = docMatch[1];
    const content = docMatch[2].trim();
    const words = content.split(/\s+/).filter(Boolean).length;
    const lines = content
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 3);
    const keyLines = lines
      .slice(0, 4)
      .map((l) => `- ${l.slice(0, 140)}${l.length > 140 ? "…" : ""}`)
      .join("\n");
    return {
      demo: true,
      suggestedPole: "CONSEIL",
      suggestedServiceTitle: `Analyse du document ${name}`.slice(0, 150),
      response:
        `${DEMO_TAG}\n\n**Analyse du document « ${name} »** (${words} mots, ${lines.length} lignes utiles).\n\n` +
        `**Premiers éléments relevés :**\n${keyLines || "- Document très court ou vide."}\n\n` +
        "**Recommandations :** vérifiez que le besoin, le budget et le délai sont explicites ; nos consultants peuvent transformer ce document en cahier des charges chiffré.\n\n" +
        CTA,
    };
  }
  const topic = AI_TOPICS.find((t) => t.test.test(message));
  if (topic) {
    return {
      demo: true,
      suggestedPole: topic.pole,
      suggestedServiceTitle: topic.title,
      response: `${DEMO_TAG}\n\n${topic.answer}\n\n${CTA}`,
    };
  }
  if (/(ambassadeur|partenaire|parrain|commission)/i.test(message)) {
    return {
      demo: true,
      response: `${DEMO_TAG}\n\nVous pouvez rejoindre notre réseau :\n- **Ambassadeur** : vous recommandez nos services et touchez une commission (jusqu'à 10 %) sur chaque projet signé ; matricule et QR code personnels.\n- **Partenaire** (revendeur, centre de formation, intégrateur) : candidature depuis la page Partenaires.\n\nVous avez aussi un projet à confier ?\n${CTA}`,
    };
  }
  return {
    demo: true,
    response:
      `${DEMO_TAG}\n\nSEN AURA TECH vous accompagne sur 6 pôles :\n` +
      "- **Solutions numériques** : sites, applications, paiements Wave / Orange Money, IA.\n" +
      "- **Infrastructures** : solaire, vidéosurveillance, réseaux & fibre.\n" +
      "- **Conseil** : audit, cybersécurité, transformation digitale.\n" +
      "- **Academy** : formations certifiantes.\n" +
      "- **Marketplace** : professionnels vérifiés près de chez vous.\n" +
      "- **Boutique** : matériel pro livré partout au Sénégal.\n\n" +
      "Précisez votre besoin (type de projet, ville, budget, délai) pour une estimation plus précise.\n\n" +
      CTA,
  };
}

const aiHits = new Map<string, number[]>();

export const aiRoutes: MockRoute[] = [
  /* ================= IA ================= */
  {
    method: "POST",
    path: "/api/ai/chat",
    auth: "public",
    handler: (ctx) => {
      const parsed = parse(aiChatSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const key = ctx.session?.sub || "anonyme";
      const now = Date.now();
      const hits = (aiHits.get(key) || []).filter((t) => now - t < 10 * 60_000);
      if (hits.length >= 20)
        return fail(429, "Vous avez posé beaucoup de questions : réessayez dans quelques minutes.");
      hits.push(now);
      aiHits.set(key, hits);
      return ok({ ...demoAiAnswer(parsed.data.message) });
    },
  },
];
