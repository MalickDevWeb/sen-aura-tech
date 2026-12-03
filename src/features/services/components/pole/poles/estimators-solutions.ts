/** Pôles : estimateur du pôle Solutions Numériques (projet logiciel). */
import { list, str } from "./estimator-helpers";
import type { PoleEstimator } from "./types";

const APP_BASE: Record<string, { price: number; label: string; weeks: string }> = {
  WEB: { price: 400000, label: "Site / plateforme web", weeks: "4 à 6 semaines" },
  MOBILE: { price: 650000, label: "Application mobile", weeks: "6 à 8 semaines" },
  ERP: { price: 950000, label: "ERP / CRM sur mesure", weeks: "8 à 12 semaines" },
  AI: { price: 800000, label: "Agent IA / chatbot", weeks: "4 à 8 semaines" },
  DEVOPS: { price: 500000, label: "Cloud & DevOps", weeks: "3 à 5 semaines" },
  CYBER: { price: 600000, label: "Audit de sécurité", weeks: "2 à 4 semaines" },
};

export const solutionsEstimator: PoleEstimator = {
  id: "projet",
  label: "Projet logiciel",
  title: "Estimez votre projet",
  subtitle: "Choisissez le type de projet, les modules et le niveau de support : l'estimation se met à jour en direct.",
  fields: [
    {
      kind: "choice",
      id: "type",
      label: "Type de projet",
      options: Object.entries(APP_BASE).map(([value, b]) => ({ value, label: b.label })),
    },
    {
      kind: "multi",
      id: "modules",
      label: "Modules et fonctionnalités",
      options: [
        "Paiement Wave & Orange Money",
        "Espace client / authentification",
        "Tableau de bord & statistiques",
        "Application mobile associée",
        "Assistant IA intégré",
        "Multilingue (FR / EN / Wolof)",
        "Intégration ERP / API tierce",
        "Hébergement & sauvegardes",
      ],
    },
    {
      kind: "choice",
      id: "sla",
      label: "Support après livraison",
      options: [
        { value: "STANDARD", label: "Standard", hint: "5j/7 · réponse sous 24 h" },
        { value: "H24", label: "Entreprise 24/7", hint: "Astreinte · intervention 2 h" },
      ],
    },
  ],
  initial: {
    type: "WEB",
    modules: ["Paiement Wave & Orange Money", "Espace client / authentification"],
    sla: "STANDARD",
  },
  compute: (v, fmt) => {
    const base = APP_BASE[str(v.type)] ?? APP_BASE.WEB;
    const modules = list(v.modules);
    const sla = str(v.sla) === "H24";
    const total = base.price + modules.length * 120000 + (sla ? 250000 : 0);
    return {
      amountFcfa: total,
      lines: [
        { label: "Délai indicatif", value: base.weeks },
        { label: "Garantie après livraison", value: "6 mois incluse" },
        { label: "Acompte (30 %)", value: fmt(total * 0.3) },
      ],
      quoteTitle: `${base.label} — ${modules.length} module(s), support ${sla ? "24/7" : "standard"} (estimation ${fmt(total)})`,
    };
  },
  resultLabel: "Estimation HT",
  cta: "Demander ce devis",
};
