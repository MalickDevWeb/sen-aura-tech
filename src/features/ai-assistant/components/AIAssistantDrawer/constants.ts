import type { Message } from "./types";

export const WELCOME: Message = {
  sender: "ai",
  text: "Bonjour ! Je suis **SEN AURA AI**, votre conseiller technique. Je peux vous aider à cadrer un projet (application, installation solaire, vidéosurveillance), trouver un professionnel ou choisir une formation.",
};

export const SUGGESTIONS = [
  "Combien coûte une application mobile e-commerce avec paiement Wave ?",
  "Je cherche un installateur de caméras et de panneaux solaires à Thiès.",
  "Quelles formations en IA et Cloud me conseillez-vous ?",
];

/** Documents texte analysables directement (le serveur ne lit pas encore les PDF). */
export const DOC_ACCEPT = ".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json";
export const DOC_MAX_BYTES = 200 * 1024;
export const DOC_MAX_CHARS = 20000;
