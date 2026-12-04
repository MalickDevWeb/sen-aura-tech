/** Faux serveur — Recrutement : données de démonstration (offres et candidatures de chaque objet). */
import type { CvPurpose, CvStatus, OfferStatus, OfferType, WorkMode } from "@/domains/contenu";

interface DemoOffer {
  title: string;
  type: OfferType;
  location: string;
  workMode: WorkMode;
  description: string;
  profile: string;
  status: OfferStatus;
  ageDays: number;
  deadlineInDays?: number;
}

export const DEMO_OFFERS: DemoOffer[] = [
  {
    title: "Développeur·se full-stack React / Node.js",
    type: "EMPLOI",
    location: "Dakar",
    workMode: "HYBRIDE",
    description:
      "Vous rejoignez le pôle Solutions numériques : applications web et mobiles pour nos clients (commerce, santé, éducation), intégration des paiements Wave et Orange Money, mise en production et suivi.",
    profile:
      "2 ans d'expérience minimum en React et Node.js, goût du travail soigné, autonomie. Une première expérience des paiements mobiles est un plus.",
    status: "PUBLIEE",
    ageDays: 12,
    deadlineInDays: 30,
  },
  {
    title: "Stage — technicien·ne vidéosurveillance et solaire",
    type: "STAGE",
    location: "Thiès",
    workMode: "SUR_SITE",
    description:
      "Stage de 3 à 6 mois au sein du pôle Infrastructures : pose de caméras, câblage réseau, installation de kits solaires chez nos clients, sous la conduite d'un chef de chantier.",
    profile: "Étudiant·e en électrotechnique, électricité ou réseaux ; rigueur, sens de la sécurité, permis apprécié.",
    status: "PUBLIEE",
    ageDays: 5,
  },
  {
    title: "Formateur·rice bénévole — initiation au numérique",
    type: "BENEVOLAT",
    location: "Dakar (Pikine)",
    workMode: "SUR_SITE",
    description:
      "Animer, deux samedis par mois, des ateliers d'initiation au numérique pour les jeunes du quartier avec SEN AURA ACADEMY : bureautique, sécurité en ligne, premiers pas en programmation.",
    profile: "Pédagogue et patient·e, à l'aise avec l'outil informatique ; aucune expérience d'enseignement exigée.",
    status: "BROUILLON",
    ageDays: 2,
  },
];

interface DemoCandidate {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  speciality: string;
  experienceLevel: string;
  linkedinUrl?: string;
  bioSkills?: string;
  purpose: CvPurpose;
  /** Position de l'offre visée dans DEMO_OFFERS. */
  offerIndex?: number;
  status: CvStatus;
  internalNote?: string;
  ageDays: number;
}

export const DEMO_CANDIDATES: DemoCandidate[] = [
  {
    id: "CV-0002",
    fullName: "Moussa Faye",
    email: "moussa.faye@example.sn",
    phone: "+221 76 512 40 18",
    speciality: "Développement Web & Mobile",
    experienceLevel: "Intermédiaire (2-4 ans)",
    linkedinUrl: "https://www.linkedin.com/in/moussa-faye",
    bioSkills: "React, Next.js, NestJS ; intégration Wave pour deux boutiques en ligne. Disponible sous un mois.",
    purpose: "OFFRE",
    offerIndex: 0,
    status: "EN_ETUDE",
    internalNote: "Bon portfolio. Prévoir un test technique.",
    ageDays: 8,
  },
  {
    id: "CV-0003",
    fullName: "Awa Ndiaye",
    email: "awa.ndiaye@example.sn",
    phone: "+221 77 301 22 90",
    speciality: "Énergie Solaire & Électricité",
    experienceLevel: "Étudiant / Recherche de stage",
    bioSkills: "BTS électrotechnique en cours (2e année), stage d'été chez un installateur à Mbour.",
    purpose: "OFFRE",
    offerIndex: 1,
    status: "NOUVELLE",
    ageDays: 3,
  },
  {
    id: "CV-0004",
    fullName: "Ibrahima Sarr",
    email: "ibrahima.sarr@example.sn",
    phone: "+221 78 640 11 05",
    speciality: "Autre domaine technique",
    experienceLevel: "Senior (5 ans et +)",
    bioSkills: "Enseignant de mathématiques, je souhaite aider bénévolement aux ateliers numériques du week-end.",
    purpose: "BENEVOLAT",
    status: "NOUVELLE",
    ageDays: 4,
  },
  {
    id: "CV-0005",
    fullName: "Fatou Diagne",
    email: "fatou.diagne@example.sn",
    phone: "+221 70 822 64 31",
    speciality: "Marketing Digital & Vente B2B",
    experienceLevel: "Consultant / Freelance",
    linkedinUrl: "https://www.linkedin.com/in/fatou-diagne",
    bioSkills: "Croissance B2B, réseau d'entreprises à Dakar ; envie de participer au lancement des offres PME.",
    purpose: "PARTICIPATION",
    status: "ENTRETIEN",
    internalNote: "Entretien avec les cofondateurs prévu la semaine prochaine.",
    ageDays: 10,
  },
];
