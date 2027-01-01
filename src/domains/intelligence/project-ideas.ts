export interface CommercialProjectIdea {
  service: string;
  reasonToExplore: string;
  questionToValidate: string;
}

const PROJECT_IDEAS: Record<string, CommercialProjectIdea[]> = {
  COMMERCE: [
    {
      service: "Développement Web & Mobile",
      reasonToExplore:
        "Cette catégorie peut justifier d'explorer une vitrine ou un parcours de commande; aucun besoin n'est établi.",
      questionToValidate: "Comment vos clients découvrent-ils vos produits et passent-ils commande aujourd'hui ?",
    },
    {
      service: "ERP & CRM",
      reasonToExplore: "Le suivi commercial ou des stocks est une piste à vérifier auprès de l'équipe.",
      questionToValidate: "Comment gérez-vous actuellement les stocks, les ventes et les commandes ?",
    },
  ],
  RESTAURANT: [
    {
      service: "Développement Web & Mobile",
      reasonToExplore:
        "Un menu ou une réservation en ligne est une piste possible, pas un besoin déduit de la catégorie.",
      questionToValidate: "Vos clients trouvent-ils facilement votre menu et peuvent-ils réserver en ligne ?",
    },
    {
      service: "ERP & CRM",
      reasonToExplore:
        "Une gestion unifiée des ventes ou des stocks peut être explorée si l'équipe le juge prioritaire.",
      questionToValidate: "Quel outil utilisez-vous pour suivre les commandes et les produits disponibles ?",
    },
  ],
  HOTEL: [
    {
      service: "Développement Web & Mobile",
      reasonToExplore: "La présentation des offres ou les demandes de réservation sont des sujets à vérifier.",
      questionToValidate: "Comment les voyageurs consultent-ils vos offres et demandent-ils une réservation ?",
    },
    {
      service: "Agents IA",
      reasonToExplore: "Un assistant métier est une option à examiner seulement si le volume de demandes le justifie.",
      questionToValidate: "Comment traitez-vous les demandes reçues par téléphone, e-mail ou messagerie ?",
    },
  ],
  EDUCATION: [
    {
      service: "Développement Web & Mobile",
      reasonToExplore:
        "La diffusion des programmes ou les préinscriptions sont des pistes à confirmer avec l'établissement.",
      questionToValidate: "Où les familles ou apprenants trouvent-ils vos programmes et vos modalités d'inscription ?",
    },
    {
      service: "ERP & CRM",
      reasonToExplore: "La gestion des inscriptions est une piste possible si elle répond à une priorité exprimée.",
      questionToValidate: "Une partie de vos cours ou ressources doit-elle être accessible à distance ?",
    },
  ],
  BUREAU: [
    {
      service: "ERP & CRM",
      reasonToExplore: "La centralisation des contacts ou dossiers peut être étudiée après échange avec l'équipe.",
      questionToValidate: "Comment vos clients découvrent-ils vos services et prennent-ils rendez-vous ?",
    },
    {
      service: "Agents IA",
      reasonToExplore:
        "Une automatisation n'est pertinente que si une tâche répétitive est confirmée par l'organisation.",
      questionToValidate: "Quelles tâches administratives répétitives vous prennent le plus de temps ?",
    },
  ],
  CONSTRUCTION: [
    {
      service: "Vidéosurveillance IP",
      reasonToExplore: "Cette offre n'est pertinente que si un besoin de sécurisation de site est confirmé.",
      questionToValidate: "La sécurisation d'un chantier ou d'un site fait-elle partie de vos priorités actuelles ?",
    },
    {
      service: "ERP & CRM",
      reasonToExplore: "Le suivi des demandes ou devis est une piste à explorer sans présumer d'une difficulté.",
      questionToValidate: "Comment suivez-vous les demandes entrantes et les devis en cours ?",
    },
  ],
  TRANSPORT: [
    {
      service: "Développement Web & Mobile",
      reasonToExplore: "Un parcours de demande ou de réservation peut être discuté si cela répond à un besoin exprimé.",
      questionToValidate: "Comment vos clients réservent-ils ou suivent-ils actuellement une prestation ?",
    },
    {
      service: "ERP & CRM",
      reasonToExplore: "Le suivi de la relation client ou des opérations est une piste de discussion à valider.",
      questionToValidate: "Quels outils utilisez-vous pour organiser les clients et les opérations quotidiennes ?",
    },
  ],
  LOGISTIQUE: [
    {
      service: "ERP & CRM",
      reasonToExplore: "La gestion des commandes ou des clients peut être explorée si l'organisation le demande.",
      questionToValidate: "Comment les clients et votre équipe suivent-ils l'état des commandes ?",
    },
    {
      service: "Agents IA",
      reasonToExplore: "L'automatisation est une piste uniquement si un processus répétitif est confirmé.",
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
