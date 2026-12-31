export interface CommercialProjectIdea {
  service: string;
  reasonToExplore: string;
  questionToValidate: string;
}

const PROJECT_IDEAS: Record<string, CommercialProjectIdea[]> = {
  COMMERCE: [
    {
      service: "Site web ou boutique en ligne",
      reasonToExplore:
        "Un commerce peut vouloir présenter son catalogue et recevoir des demandes ou commandes en ligne.",
      questionToValidate: "Comment vos clients découvrent-ils vos produits et passent-ils commande aujourd'hui ?",
    },
    {
      service: "Gestion commerciale et de stock",
      reasonToExplore:
        "Le suivi des stocks, des ventes et des commandes peut être un enjeu pour une activité commerciale.",
      questionToValidate: "Comment gérez-vous actuellement les stocks, les ventes et les commandes ?",
    },
  ],
  RESTAURANT: [
    {
      service: "Site web avec menu et demandes de réservation",
      reasonToExplore: "Un restaurant peut vouloir rendre son menu et ses coordonnées plus faciles à trouver.",
      questionToValidate: "Vos clients trouvent-ils facilement votre menu et peuvent-ils réserver en ligne ?",
    },
    {
      service: "Outil de suivi des commandes et des stocks",
      reasonToExplore: "Le suivi des commandes et des stocks peut faciliter l'organisation d'un établissement.",
      questionToValidate: "Quel outil utilisez-vous pour suivre les commandes et les produits disponibles ?",
    },
  ],
  HOTEL: [
    {
      service: "Site web avec demandes de réservation",
      reasonToExplore: "Un hébergement peut souhaiter présenter ses chambres, services et disponibilités.",
      questionToValidate: "Comment les voyageurs consultent-ils vos offres et demandent-ils une réservation ?",
    },
    {
      service: "Automatisation du suivi des demandes",
      reasonToExplore: "Les demandes de séjour peuvent nécessiter des réponses et un suivi réguliers.",
      questionToValidate: "Comment traitez-vous les demandes reçues par téléphone, e-mail ou messagerie ?",
    },
  ],
  EDUCATION: [
    {
      service: "Site web avec informations et préinscriptions",
      reasonToExplore:
        "Un établissement peut vouloir présenter ses programmes et simplifier les demandes d'inscription.",
      questionToValidate: "Où les familles ou apprenants trouvent-ils vos programmes et vos modalités d'inscription ?",
    },
    {
      service: "Plateforme web de formation",
      reasonToExplore: "Une plateforme peut aider à organiser les ressources et les activités de formation.",
      questionToValidate: "Une partie de vos cours ou ressources doit-elle être accessible à distance ?",
    },
  ],
  BUREAU: [
    {
      service: "Site web professionnel et prise de rendez-vous",
      reasonToExplore: "Un cabinet peut souhaiter clarifier ses services et faciliter les demandes de rendez-vous.",
      questionToValidate: "Comment vos clients découvrent-ils vos services et prennent-ils rendez-vous ?",
    },
    {
      service: "Automatisation administrative",
      reasonToExplore: "Des tâches répétitives peuvent parfois être simplifiées par des outils numériques.",
      questionToValidate: "Quelles tâches administratives répétitives vous prennent le plus de temps ?",
    },
  ],
  CONSTRUCTION: [
    {
      service: "Site web professionnel et portfolio de réalisations",
      reasonToExplore: "Une présence en ligne peut aider à présenter les services et projets réalisés.",
      questionToValidate: "Comment présentez-vous vos réalisations et recevez-vous de nouvelles demandes ?",
    },
    {
      service: "Outil de suivi commercial des demandes et devis",
      reasonToExplore: "Le suivi des demandes et des devis peut aider à organiser les échanges avec les clients.",
      questionToValidate: "Comment suivez-vous les demandes entrantes et les devis en cours ?",
    },
  ],
  TRANSPORT: [
    {
      service: "Application de demandes ou réservations",
      reasonToExplore: "Un service de transport peut avoir intérêt à simplifier la réception et le suivi des demandes.",
      questionToValidate: "Comment vos clients réservent-ils ou suivent-ils actuellement une prestation ?",
    },
    {
      service: "Outil de gestion des clients et des opérations",
      reasonToExplore: "La centralisation des clients et des opérations peut faciliter le suivi de l'activité.",
      questionToValidate: "Quels outils utilisez-vous pour organiser les clients et les opérations quotidiennes ?",
    },
  ],
  LOGISTIQUE: [
    {
      service: "Application de gestion des commandes et du suivi",
      reasonToExplore: "La gestion des commandes et le partage de leur état peuvent être à explorer.",
      questionToValidate: "Comment les clients et votre équipe suivent-ils l'état des commandes ?",
    },
    {
      service: "Intégrations et automatisation des processus",
      reasonToExplore: "Des échanges de données répétitifs peuvent parfois être automatisés ou intégrés.",
      questionToValidate: "Quelles informations recopiez-vous entre plusieurs outils au quotidien ?",
    },
  ],
};

export function suggestCommercialProjects(category: string): CommercialProjectIdea[] {
  return (
    PROJECT_IDEAS[category.trim().toUpperCase()] ?? [
      {
        service: "Site web professionnel ou application adaptée",
        reasonToExplore: "Une présence numérique ou un outil métier peut être étudié selon l'activité réelle.",
        questionToValidate: "Quel processus souhaitez-vous améliorer en priorité grâce au numérique ?",
      },
    ]
  );
}
