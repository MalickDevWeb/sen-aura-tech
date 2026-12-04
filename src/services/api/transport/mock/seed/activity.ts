/** Données de démo : pros, commandes, solutions de la semaine, inscriptions, missions, réglages. */
import { DEFAULT_SYSTEM_CONFIG } from "@/config/system-config";
import type { CartItemDTO } from "../../../contract/types";
import { formatPhone, type MockDbData, type MockOrder, type MockProduct, type MockProvider } from "../db";
import { product } from "./catalog";
import { ID, IMG, daysAgo, inDays } from "./helpers";

export function seedProviders(): MockProvider[] {
  const p = (
    x: Omit<MockProvider, "name" | "location" | "avatar" | "available"> & { available?: boolean },
  ): MockProvider => ({
    avatar: "",
    available: true,
    ...x,
    name: x.fullName,
    location: x.region,
  });
  return [
    p({
      id: "PRO-MD-001",
      userId: ID.pro,
      fullName: "Moussa Diop",
      category: "Électricité",
      region: "Dakar",
      phone: formatPhone("771000002"),
      rating: 4.8,
      reviewsCount: 37,
      hourlyRateFCFA: 7500,
      verified: true,
      skills: ["Installation électrique", "Tableaux", "Mise aux normes", "Dépannage"],
      bio: "Électricien bâtiment et industriel, 12 ans d'expérience.",
      completedJobs: 112,
    }),
    p({
      id: "PRO-002",
      fullName: "Abdoulaye Mbaye",
      category: "Plomberie",
      region: "Rufisque",
      phone: "+221 78 432 18 90",
      rating: 4.6,
      reviewsCount: 21,
      hourlyRateFCFA: 6000,
      verified: true,
      skills: ["Sanitaire", "Recherche de fuites", "Chauffe-eau"],
      bio: "Plombier indépendant, interventions rapides sur Rufisque et Bargny.",
      completedJobs: 64,
    }),
    p({
      id: "PRO-003",
      fullName: "Seynabou Diagne",
      category: "Développement Software",
      region: "Saint-Louis",
      phone: "+221 76 210 55 43",
      rating: 4.9,
      reviewsCount: 18,
      hourlyRateFCFA: 15000,
      verified: true,
      skills: ["React", "Node.js", "Applications mobiles"],
      bio: "Développeuse full-stack, sites vitrines et applications métier.",
      completedJobs: 29,
    }),
    p({
      id: "PRO-004",
      fullName: "Pape Ndoye",
      category: "Climatisation",
      region: "Mbour",
      phone: "+221 77 845 60 12",
      rating: 4.5,
      reviewsCount: 26,
      hourlyRateFCFA: 8000,
      verified: false,
      skills: ["Split", "Maintenance", "Recharge gaz"],
      bio: "Installation et entretien de climatiseurs, Petite-Côte.",
      completedJobs: 51,
    }),
    p({
      id: "PRO-005",
      fullName: "Daouda Sarr",
      category: "Vidéosurveillance",
      region: "Thiès",
      phone: "+221 70 655 32 08",
      rating: 4.7,
      reviewsCount: 14,
      hourlyRateFCFA: 9000,
      verified: true,
      skills: ["Caméras IP", "Alarme", "Contrôle d'accès"],
      bio: "Sécurité électronique pour commerces et résidences.",
      completedJobs: 38,
    }),
  ];
}

function order(o: Omit<MockOrder, "vendorIds" | "totalFCFA">): MockOrder {
  const vendorIds = [...new Set(o.items.map((i) => i.product.vendorId).filter(Boolean) as string[])];
  const totalFCFA = o.items.reduce((sum, i) => sum + i.product.priceFCFA * i.quantity, 0);
  return { ...o, vendorIds, totalFCFA };
}

export function seedOrders(products: MockProduct[]): MockOrder[] {
  const byId = (id: string) => products.find((p) => p.id === id)!;
  const item = (id: string, quantity: number): CartItemDTO => {
    const { ownerId: _owner, status: _status, ...dto } = byId(id);
    return { product: dto, quantity };
  };
  return [
    order({
      id: "CMD-2026-0001",
      userId: ID.client,
      userName: "Awa Ndiaye",
      items: [item("PROD-ST-001", 1), item("PROD-ST-003", 1)],
      paymentMethod: "wave",
      paymentStatus: "SUCCES",
      status: "LIVREE",
      shippingAddress: "Sacré-Cœur 3, villa 45, Dakar",
      region: "Dakar",
      createdAt: daysAgo(21),
    }),
    order({
      id: "CMD-2026-0002",
      userId: ID.client,
      userName: "Awa Ndiaye",
      items: [item("PROD-ST-002", 1), item("PROD-FE-003", 1)],
      paymentMethod: "orange_money",
      paymentStatus: "EN_ATTENTE",
      status: "EN_ATTENTE",
      shippingAddress: "Sacré-Cœur 3, villa 45, Dakar",
      region: "Dakar",
      createdAt: daysAgo(2),
    }),
    order({
      id: "CMD-2026-0004",
      userId: ID.ambassador,
      userName: "Ousmane Gueye",
      items: [item("PROD-FE-002", 1), item("PROD-ST-004", 2)],
      paymentMethod: "wave",
      paymentStatus: "EN_ATTENTE",
      status: "EN_ATTENTE",
      shippingAddress: "Quartier Escale, Thiès",
      region: "Thiès",
      createdAt: daysAgo(1),
    }),
    order({
      id: "CMD-2026-0005",
      userId: ID.client,
      userName: "Awa Ndiaye",
      items: [item("PROD-ST-004", 1)],
      paymentMethod: "orange_money",
      paymentStatus: "SUCCES",
      status: "EN_PREPARATION",
      shippingAddress: "Sacré-Cœur 3, villa 45, Dakar",
      region: "Dakar",
      createdAt: daysAgo(4),
    }),
    // Commande impayée annulée automatiquement après le délai de paiement (72 h) : motif EXPIREE, stock déjà restitué.
    {
      ...order({
        id: "CMD-2026-0006",
        userId: ID.client,
        userName: "Awa Ndiaye",
        items: [item("PROD-FE-002", 1)],
        paymentMethod: "orange_money",
        paymentStatus: "EN_ATTENTE",
        status: "ANNULEE",
        shippingAddress: "Sacré-Cœur 3, villa 45, Dakar",
        region: "Dakar",
        createdAt: daysAgo(9),
      }),
      cancelReason: "EXPIREE",
      cancelledAt: daysAgo(6),
    } as MockOrder,
    // Client qui a supprimé son compte depuis : vendeur et admin voient « Compte supprimé », sans téléphone.
    order({
      id: "CMD-2026-0007",
      userId: "usr-demo-compte-supprime",
      userName: "Khady Sarr",
      items: [item("PROD-ST-003", 1)],
      paymentMethod: "wave",
      paymentStatus: "SUCCES",
      status: "LIVREE",
      shippingAddress: "HLM Grand Yoff, Dakar",
      region: "Dakar",
      createdAt: daysAgo(30),
    }),
    order({
      id: "CMD-2026-0003",
      userId: ID.partner,
      userName: "Mariama Diallo",
      items: [item("PROD-FE-001", 1), item("PROD-FE-004", 4)],
      paymentMethod: "wave",
      paymentStatus: "SUCCES",
      status: "EXPEDIEE",
      shippingAddress: "Teranga Digital, Mermoz, Dakar",
      region: "Dakar",
      createdAt: daysAgo(6),
    }),
  ];
}

const WEEKLY_SOLUTIONS = [
  {
    id: "ws-01",
    weekNumber: 1,
    title: "Teranga Rendez-vous",
    codename: "TRV",
    category: "Santé",
    problemStatement: "Les cliniques de quartier gèrent les rendez-vous sur papier, avec de longues attentes.",
    solutionDelivered: "Prise de rendez-vous par WhatsApp et rappel SMS automatique la veille.",
    technologies: ["Next.js", "WhatsApp Cloud API", "PostgreSQL"],
    durationDays: 7,
    status: "LIVRÉ & OPÉRATIONNEL" as const,
    impactMetric: "-40 % de rendez-vous manqués",
    image: IMG.solutions,
    active: true,
    isPublished: true,
    featured: true,
  },
  {
    id: "ws-02",
    weekNumber: 2,
    title: "Marché Digital Thiès",
    codename: "MDT",
    category: "Commerce",
    problemStatement: "Les commerçants du marché central n'ont pas de vitrine en ligne.",
    solutionDelivered: "Catalogue mobile partagé avec paiement Wave et Orange Money.",
    technologies: ["React", "Wave API", "Cloudinary"],
    durationDays: 7,
    status: "LIVRÉ & OPÉRATIONNEL" as const,
    impactMetric: "120 commerçants inscrits",
    image: IMG.marketplace,
    active: true,
    isPublished: true,
  },
  {
    id: "ws-03",
    weekNumber: 3,
    title: "Suivi Hivernage",
    codename: "SHV",
    category: "Agriculture",
    problemStatement: "Les producteurs manquent d'informations pluviométriques locales.",
    solutionDelivered: "Alertes météo et conseils de semis par SMS en wolof et en français.",
    technologies: ["Python", "API météo", "SMS"],
    durationDays: 7,
    status: "EN COURS DE SPRINT" as const,
    impactMetric: "Pilote : 300 producteurs",
    image: IMG.infra,
    active: true,
    isPublished: true,
  },
];

export function seedConfig(): Record<string, any> {
  const base = JSON.parse(JSON.stringify(DEFAULT_SYSTEM_CONFIG));
  base.lastUpdated = daysAgo(1);
  base.updatedBy = "Admin SEN AURA (TEST)";
  base.homeShowcase.weeklySolutions.items = WEEKLY_SOLUTIONS;
  return base;
}

const STUDENTS = [
  { userId: ID.client as string | null, name: "Awa Ndiaye" },
  { userId: ID.partner as string | null, name: "Mariama Diallo" },
  { userId: ID.ambassador as string | null, name: "Ousmane Gueye" },
  { userId: null, name: "Aliou Badji" },
  { userId: null, name: "Coumba Faye" },
  { userId: null, name: "Serigne Mbacké Ndiaye" },
];

export function seedEnrollments(): MockDbData["enrollments"] {
  const plan: [string, number[], number[]][] = [
    // [formation, index des apprenants, progression]
    ["CRS-AS-001", [0, 3, 4], [45, 80, 100]],
    ["CRS-AS-002", [2, 5], [20, 60]],
    ["CRS-CB-001", [1, 3, 5], [100, 35, 10]],
    ["CRS-CB-002", [4], [55]],
  ];
  const out: MockDbData["enrollments"] = [];
  plan.forEach(([courseId, students, progress], c) =>
    students.forEach((si, k) => {
      const done = progress[k] === 100;
      out.push({
        id: `ENR-${String(out.length + 1).padStart(3, "0")}`,
        userId: STUDENTS[si].userId,
        studentName: STUDENTS[si].name,
        courseId,
        progressPercent: progress[k],
        certificateId: done ? `SAT-CERT-2026-${String(40 + c * 3 + k).padStart(4, "0")}` : undefined,
        createdAt: daysAgo(40 - c * 5 - k * 3),
      });
    }),
  );
  return out;
}

export function seedMissions(): MockDbData["missions"] {
  const awa = { clientId: ID.client, clientName: "Awa Ndiaye", clientPhone: formatPhone("771000001") };
  const mariama = { clientId: ID.partner, clientName: "Mariama Diallo", clientPhone: formatPhone("771000008") };
  const mine = { proId: "PRO-MD-001", proUserId: ID.pro as string | null, category: "Électricité" };
  const open = { proId: null, proUserId: null, category: "Électricité" };
  return [
    {
      id: "MIS-001",
      ...mine,
      ...awa,
      title: "Remplacement du tableau électrique",
      description: "Tableau vétuste, disjoncteur qui saute régulièrement.",
      region: "Dakar",
      address: "Sacré-Cœur 3, villa 45",
      budgetFCFA: 85000,
      status: "NOUVELLE",
      scheduledAt: inDays(3),
      createdAt: daysAgo(1),
    },
    {
      id: "MIS-002",
      ...mine,
      ...mariama,
      title: "Câblage d'un open space (12 postes)",
      description: "Prises RJ45 et électriques pour les nouveaux bureaux.",
      region: "Dakar",
      address: "Mermoz, Dakar",
      budgetFCFA: 320000,
      status: "EN_COURS",
      scheduledAt: daysAgo(2),
      createdAt: daysAgo(9),
    },
    {
      id: "MIS-003",
      ...mine,
      ...awa,
      title: "Installation de luminaires extérieurs",
      description: "4 appliques et un détecteur de présence.",
      region: "Dakar",
      address: "Sacré-Cœur 3, villa 45",
      budgetFCFA: 45000,
      status: "TERMINEE",
      scheduledAt: daysAgo(30),
      createdAt: daysAgo(35),
    },
    {
      id: "MIS-004",
      ...mine,
      ...mariama,
      title: "Pose d'un onduleur pour la salle serveur",
      description: "Raccordement d'un onduleur 3 kVA et prises ondulées.",
      region: "Dakar",
      address: "Mermoz, Dakar",
      budgetFCFA: 60000,
      status: "ACCEPTEE",
      scheduledAt: inDays(6),
      createdAt: daysAgo(3),
    },
    {
      id: "MIS-005",
      ...open,
      clientId: "ext-client-01",
      clientName: "Boutique Keur Yaye",
      clientPhone: "+221 77 455 12 30",
      title: "Dépannage d'une panne générale",
      description: "Plus de courant dans la boutique depuis ce matin.",
      region: "Dakar",
      address: "Marché HLM, Dakar",
      budgetFCFA: 25000,
      status: "NOUVELLE",
      scheduledAt: inDays(1),
      createdAt: daysAgo(0),
    },
    {
      id: "MIS-006",
      ...open,
      clientId: "ext-client-02",
      clientName: "École Les Cajous",
      clientPhone: "+221 33 820 44 10",
      title: "Mise aux normes de 6 salles de classe",
      description: "Remplacement des prises et ajout de disjoncteurs différentiels.",
      region: "Dakar",
      address: "Pikine, Dakar",
      budgetFCFA: 410000,
      status: "NOUVELLE",
      scheduledAt: inDays(10),
      createdAt: daysAgo(2),
    },
  ];
}
