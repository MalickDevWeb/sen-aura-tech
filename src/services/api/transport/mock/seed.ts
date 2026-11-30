/**
 * Jeu de données de démonstration (mode démo) : comptes TEST pour chaque rôle, catalogue
 * multi-vendeurs, formations par formateur, prestataires, missions, devis, commandes,
 * ambassadeurs, partenaires, configuration du site (avec les 3 cofondateurs réels).
 *
 * Les dates sont relatives au moment du peuplement pour rester réalistes.
 */
import { DEFAULT_SYSTEM_CONFIG } from "@/config/system-config";
import type { CartItemDTO } from "../../contract/types";
import {
  formatPhone,
  hashPin,
  MOCK_DB_VERSION,
  type MockCourse,
  type MockDbData,
  type MockOrder,
  type MockProduct,
  type MockProfileRow,
  type MockProvider,
  type MockUser,
} from "./db";
import { TEST_ACCOUNTS } from "./test-accounts";

const DAY = 24 * 3600 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString();
const inDays = (n: number) => new Date(Date.now() + n * DAY).toISOString();

const IMG = {
  boutique: "/images/pages/boutique.webp",
  infra: "/images/pages/infrastructures.webp",
  network: "/images/pages/banner-network.webp",
  code: "/images/pages/banner-code.webp",
  academy: "/images/pages/academy.webp",
  solutions: "/images/pages/solutions.webp",
  marketplace: "/images/pages/marketplace.webp",
  conseil: "/images/pages/conseil.webp",
};

const ID = {
  client: "usr-test-client",
  pro: "usr-test-pro",
  vendor1: "usr-test-vendeur-1",
  vendor2: "usr-test-vendeur-2",
  trainer1: "usr-test-formateur-1",
  trainer2: "usr-test-formateur-2",
  ambassador: "usr-test-ambassadeur",
  partner: "usr-test-partenaire",
  admin: "usr-test-admin",
  proPending: "usr-test-pro-attente",
  vendorPending: "usr-test-vendeur-attente",
} as const;

function seedUsers(): MockUser[] {
  return TEST_ACCOUNTS.map((a, i) => {
    const isPro = ["PROFESSIONAL", "VENDEUR", "FORMATEUR"].includes(a.role);
    const pending = a.group === "attente";
    return {
      id: a.id,
      phone: formatPhone(a.phone),
      cleanPhone: a.phone,
      email: a.email,
      fullName: a.fullName,
      role: a.role,
      region: a.region,
      pinHash: hashPin(a.pin),
      status: "ACTIVE",
      proStatus: isPro ? (pending ? "EN_ATTENTE" : "ACTIF_ABONNE") : undefined,
      proApproved: isPro ? !pending : undefined,
      failedAttempts: 0,
      lockedUntil: null,
      isTestAccount: true,
      createdAt: daysAgo(120 - i * 7),
    };
  });
}

function activeProfile(
  userId: string,
  type: MockProfileRow["profile_type"],
  fields: Partial<MockProfileRow>,
  plan: { id: string; name: string; price: number; cycle?: string },
  createdDaysAgo: number
): MockProfileRow {
  const id = `profile-${userId}-${type}`;
  return {
    id,
    user_id: userId,
    profile_type: type,
    status: "ACTIVE",
    display_name: null,
    company_name: null,
    academy_name: null,
    profession: null,
    bio: null,
    region: null,
    address: null,
    created_at: daysAgo(createdDaysAgo),
    ...fields,
    subscriptions: [
      {
        id: `sub-${userId}-${type}`,
        user_profile_id: id,
        plan_id: plan.id,
        plan_name: plan.name,
        billing_cycle: plan.cycle || "MONTHLY",
        price_fcfa: plan.price,
        payment_method: plan.price ? "WAVE" : "FREE",
        status: "ACTIVE",
        expires_at: inDays(25),
        features: [],
        created_at: daysAgo(createdDaysAgo),
      },
    ],
  };
}

function pendingProfile(userId: string, type: MockProfileRow["profile_type"], fields: Partial<MockProfileRow>, plan: { id: string; name: string; price: number }, createdDaysAgo: number): MockProfileRow {
  const row = activeProfile(userId, type, fields, plan, createdDaysAgo);
  return {
    ...row,
    status: "PENDING",
    subscriptions: row.subscriptions.map((sub) => ({ ...sub, status: "PENDING_PAYMENT" as const, expires_at: null })),
  };
}

function seedProfiles(): MockProfileRow[] {
  return [
    pendingProfile(ID.vendorPending, "VENDEUR", { display_name: "Rokhaya Sène", company_name: "Sène Mode & Tech", bio: "Accessoires téléphonie et petite électronique.", region: "Ziguinchor", address: "Boucotte, Ziguinchor" }, { id: "vendeur-pro", name: "Boutique Pro", price: 14900 }, 2),
    activeProfile(ID.pro, "PROFESSIONAL", { display_name: "Moussa Diop Électricité", profession: "Électricité", bio: "Électricien bâtiment et industriel, 12 ans d'expérience, installations conformes NS 01-001.", region: "Dakar", address: "Grand Yoff, Dakar" }, { id: "pro-standard", name: "Pro Standard", price: 9900 }, 100),
    activeProfile(ID.vendor1, "VENDEUR", { display_name: "Fatou Sall", company_name: "Sall Tech Store", bio: "Matériel informatique et téléphonie neufs, garantie 12 mois.", region: "Dakar", address: "Avenue Lamine Guèye, Plateau, Dakar" }, { id: "vendeur-pro", name: "Boutique Pro", price: 14900 }, 95),
    activeProfile(ID.vendor2, "VENDEUR", { display_name: "Ibrahima Fall", company_name: "Fall Énergie Solaire", bio: "Kits solaires, onduleurs et vidéosurveillance pour particuliers et PME.", region: "Thiès", address: "Route de Dakar, Thiès" }, { id: "vendeur-pro", name: "Boutique Pro", price: 14900 }, 90),
    activeProfile(ID.trainer1, "FORMATEUR", { display_name: "Aminata Sy", academy_name: "Aminata Sy Academy", bio: "Ingénieure logiciel, formatrice React et Python.", region: "Dakar" }, { id: "formateur-standard", name: "Formateur Standard", price: 9900 }, 85),
    activeProfile(ID.trainer2, "FORMATEUR", { display_name: "Cheikh Ba", academy_name: "Ba Réseaux & Sécurité", bio: "Expert réseaux et cybersécurité, certifié CCNA et ISO 27001.", region: "Saint-Louis" }, { id: "formateur-standard", name: "Formateur Standard", price: 9900 }, 80),
    activeProfile(ID.ambassador, "AMBASSADOR", { display_name: "Ousmane Gueye", profession: "Commercial terrain", region: "Thiès" }, { id: "ambassadeur-gratuit", name: "Réseau Ambassadeur", price: 0, cycle: "FREE" }, 70),
    {
      ...activeProfile(ID.proPending, "PROFESSIONAL", { display_name: "Lamine Faye", profession: "Climatisation", region: "Kaolack" }, { id: "pending", name: "En attente de validation", price: 0 }, 3),
      status: "PENDING",
      subscriptions: [
        {
          id: `sub-${ID.proPending}-PROFESSIONAL`,
          user_profile_id: `profile-${ID.proPending}-PROFESSIONAL`,
          plan_id: "pending",
          plan_name: "En attente de validation",
          billing_cycle: "MONTHLY",
          price_fcfa: 0,
          status: "PENDING_PAYMENT",
          features: [],
          created_at: daysAgo(3),
        },
      ],
    },
  ];
}

function product(p: Omit<MockProduct, "image" | "mainMediaUrl" | "mediaType" | "galleryImages" | "status" | "featured"> & { image: string; featured?: boolean }): MockProduct {
  return { mediaType: "image", mainMediaUrl: p.image, galleryImages: [], status: "PUBLIE", featured: false, ...p };
}

function seedProducts(): MockProduct[] {
  const v1 = { ownerId: ID.vendor1, vendorId: ID.vendor1, vendorName: "Sall Tech Store" };
  const v2 = { ownerId: ID.vendor2, vendorId: ID.vendor2, vendorName: "Fall Énergie Solaire" };
  return [
    product({ id: "PROD-ST-001", ...v1, name: "Ordinateur portable HP ProBook 450 G10", category: "Ordinateurs", brand: "HP", priceFCFA: 545000, stock: 12, image: IMG.boutique, description: "Intel Core i5 13e gén., 16 Go RAM, SSD 512 Go, écran 15,6\" Full HD. Garantie 12 mois.", specs: { Processeur: "Intel Core i5-1335U", Mémoire: "16 Go DDR4", Stockage: "SSD 512 Go", Écran: "15,6\" FHD" }, featured: true, rating: 4.7, createdAt: daysAgo(60) }),
    product({ id: "PROD-ST-002", ...v1, name: "Samsung Galaxy A55 5G 256 Go", category: "Téléphonie & Tablettes", brand: "Samsung", priceFCFA: 289000, stock: 20, image: IMG.marketplace, description: "Écran Super AMOLED 6,6\", triple capteur 50 Mpx, double SIM compatible Orange, Free et Expresso.", specs: { Stockage: "256 Go", RAM: "8 Go", Batterie: "5000 mAh" }, rating: 4.6, createdAt: daysAgo(55) }),
    product({ id: "PROD-ST-003", ...v1, name: "Routeur Wi-Fi 6 TP-Link Archer AX55", category: "Serveurs & Réseaux", brand: "TP-Link", priceFCFA: 69000, stock: 35, image: IMG.network, description: "Wi-Fi 6 double bande jusqu'à 3 Gbit/s, idéal pour bureaux et domiciles fibrés.", specs: { Norme: "802.11ax", Ports: "4 × Gigabit LAN" }, rating: 4.5, createdAt: daysAgo(40) }),
    product({ id: "PROD-ST-004", ...v1, name: "Licence Microsoft 365 Business Standard (1 an)", category: "Logiciels & Licences", brand: "Microsoft", priceFCFA: 98000, stock: 100, image: IMG.code, description: "Word, Excel, Teams, Outlook et 1 To OneDrive par utilisateur. Activation sous 24 h.", specs: { Durée: "12 mois", Utilisateurs: "1" }, rating: 4.8, createdAt: daysAgo(30) }),
    product({ id: "PROD-FE-001", ...v2, name: "Kit solaire autonome 3 kWc avec batterie lithium", category: "Solaire & Énergie", brand: "Jinko / Victron", priceFCFA: 2150000, stock: 5, image: IMG.infra, description: "6 panneaux 500 W, onduleur hybride 5 kVA, batterie lithium 5 kWh. Installation possible à Thiès et Dakar.", specs: { Puissance: "3 kWc", Batterie: "Lithium 5 kWh", Onduleur: "Hybride 5 kVA" }, featured: true, rating: 4.9, createdAt: daysAgo(50) }),
    product({ id: "PROD-FE-002", ...v2, name: "Onduleur hybride 5 kVA MPPT", category: "Solaire & Énergie", brand: "Must", priceFCFA: 465000, stock: 9, image: IMG.solutions, description: "Onduleur pur sinus avec régulateur MPPT 80 A, compatible batteries plomb et lithium.", specs: { Puissance: "5 kVA", Régulateur: "MPPT 80 A" }, rating: 4.4, createdAt: daysAgo(45) }),
    product({ id: "PROD-FE-003", ...v2, name: "Kit vidéosurveillance 4 caméras IP PoE", category: "Vidéosurveillance & Alarme", brand: "Hikvision", priceFCFA: 395000, stock: 14, image: IMG.conseil, description: "4 caméras 4 Mpx vision nocturne, enregistreur NVR 1 To, consultation à distance sur smartphone.", specs: { Caméras: "4 × 4 Mpx", Stockage: "1 To" }, rating: 4.6, createdAt: daysAgo(35) }),
    product({ id: "PROD-FE-004", ...v2, name: "Lampadaire solaire LED 100 W", category: "Solaire & Énergie", brand: "SunLight", priceFCFA: 85000, stock: 40, image: IMG.infra, description: "Éclairage public ou de cour, détecteur de mouvement, autonomie 3 nuits.", specs: { Puissance: "100 W", Autonomie: "3 nuits" }, rating: 4.3, createdAt: daysAgo(20) }),
  ];
}

function course(c: Omit<MockCourse, "instructor" | "duration" | "studentsCount" | "status" | "instructorAvatar" | "certificateProvided"> & { status?: MockCourse["status"] }): MockCourse {
  return {
    instructorAvatar: "",
    certificateProvided: true,
    status: "PUBLIE",
    ...c,
    instructor: c.instructorName,
    duration: `${c.durationHours} h`,
    studentsCount: c.studentsEnrolled,
  };
}

function seedCourses(): MockCourse[] {
  const t1 = { ownerId: ID.trainer1, instructorName: "Aminata Sy" };
  const t2 = { ownerId: ID.trainer2, instructorName: "Cheikh Ba" };
  return [
    course({ id: "CRS-AS-001", ...t1, title: "Développement Web moderne avec React & Next.js", category: "Informatique & Dev", level: "Intermédiaire", durationHours: 36, priceFCFA: 75000, rating: 4.8, studentsEnrolled: 214, thumbnail: IMG.code, lessonsCount: 42, description: "Construisez des applications web rapides et accessibles, du composant au déploiement." }),
    course({ id: "CRS-AS-002", ...t1, title: "Python pour l'analyse de données", category: "Intelligence Artificielle", level: "Débutant", durationHours: 24, priceFCFA: 55000, rating: 4.7, studentsEnrolled: 167, thumbnail: IMG.academy, lessonsCount: 30, description: "Pandas, visualisation et premiers modèles, avec des jeux de données sénégalais." }),
    course({ id: "CRS-CB-001", ...t2, title: "Cybersécurité essentielle pour les PME", category: "Infrastructures & Sécurité", level: "Tous niveaux", durationHours: 18, priceFCFA: 60000, rating: 4.9, studentsEnrolled: 98, thumbnail: IMG.network, lessonsCount: 22, description: "Sécuriser postes, messagerie et paiements mobiles ; plan de réponse aux incidents." }),
    course({ id: "CRS-CB-002", ...t2, title: "Installation fibre optique et réseaux d'entreprise", category: "Infrastructures & Sécurité", level: "Avancé", durationHours: 40, priceFCFA: 120000, rating: 4.6, studentsEnrolled: 61, thumbnail: IMG.infra, lessonsCount: 35, description: "Soudure, tests réflectométriques, baies de brassage et VLAN, avec travaux pratiques." }),
    course({ id: "CRS-CB-003", ...t2, title: "Administration Linux et cloud (brouillon)", category: "Cloud & DevOps", level: "Intermédiaire", durationHours: 28, priceFCFA: 90000, rating: 0, studentsEnrolled: 0, thumbnail: IMG.solutions, lessonsCount: 12, description: "Formation en préparation.", status: "BROUILLON" }),
  ];
}

function seedProviders(): MockProvider[] {
  const p = (x: Omit<MockProvider, "name" | "location" | "avatar" | "available"> & { available?: boolean }): MockProvider => ({
    avatar: "",
    available: true,
    ...x,
    name: x.fullName,
    location: x.region,
  });
  return [
    p({ id: "PRO-MD-001", userId: ID.pro, fullName: "Moussa Diop", category: "Électricité", region: "Dakar", phone: formatPhone("771000002"), rating: 4.8, reviewsCount: 37, hourlyRateFCFA: 7500, verified: true, skills: ["Installation électrique", "Tableaux", "Mise aux normes", "Dépannage"], bio: "Électricien bâtiment et industriel, 12 ans d'expérience.", completedJobs: 112 }),
    p({ id: "PRO-002", fullName: "Abdoulaye Mbaye", category: "Plomberie", region: "Rufisque", phone: "+221 78 432 18 90", rating: 4.6, reviewsCount: 21, hourlyRateFCFA: 6000, verified: true, skills: ["Sanitaire", "Recherche de fuites", "Chauffe-eau"], bio: "Plombier indépendant, interventions rapides sur Rufisque et Bargny.", completedJobs: 64 }),
    p({ id: "PRO-003", fullName: "Seynabou Diagne", category: "Développement Software", region: "Saint-Louis", phone: "+221 76 210 55 43", rating: 4.9, reviewsCount: 18, hourlyRateFCFA: 15000, verified: true, skills: ["React", "Node.js", "Applications mobiles"], bio: "Développeuse full-stack, sites vitrines et applications métier.", completedJobs: 29 }),
    p({ id: "PRO-004", fullName: "Pape Ndoye", category: "Climatisation", region: "Mbour", phone: "+221 77 845 60 12", rating: 4.5, reviewsCount: 26, hourlyRateFCFA: 8000, verified: false, skills: ["Split", "Maintenance", "Recharge gaz"], bio: "Installation et entretien de climatiseurs, Petite-Côte.", completedJobs: 51 }),
    p({ id: "PRO-005", fullName: "Daouda Sarr", category: "Vidéosurveillance", region: "Thiès", phone: "+221 70 655 32 08", rating: 4.7, reviewsCount: 14, hourlyRateFCFA: 9000, verified: true, skills: ["Caméras IP", "Alarme", "Contrôle d'accès"], bio: "Sécurité électronique pour commerces et résidences.", completedJobs: 38 }),
  ];
}

function order(o: Omit<MockOrder, "vendorIds" | "totalFCFA">): MockOrder {
  const vendorIds = [...new Set(o.items.map((i) => i.product.vendorId).filter(Boolean) as string[])];
  const totalFCFA = o.items.reduce((sum, i) => sum + i.product.priceFCFA * i.quantity, 0);
  return { ...o, vendorIds, totalFCFA };
}

function seedOrders(products: MockProduct[]): MockOrder[] {
  const byId = (id: string) => products.find((p) => p.id === id)!;
  const item = (id: string, quantity: number): CartItemDTO => {
    const { ownerId: _owner, status: _status, ...dto } = byId(id);
    return { product: dto, quantity };
  };
  return [
    order({ id: "CMD-2026-0001", userId: ID.client, userName: "Awa Ndiaye", items: [item("PROD-ST-001", 1), item("PROD-ST-003", 1)], paymentMethod: "wave", paymentStatus: "SUCCES", status: "LIVREE", shippingAddress: "Sacré-Cœur 3, villa 45, Dakar", region: "Dakar", createdAt: daysAgo(21) }),
    order({ id: "CMD-2026-0002", userId: ID.client, userName: "Awa Ndiaye", items: [item("PROD-ST-002", 1), item("PROD-FE-003", 1)], paymentMethod: "orange_money", paymentStatus: "EN_ATTENTE", status: "EN_ATTENTE", shippingAddress: "Sacré-Cœur 3, villa 45, Dakar", region: "Dakar", createdAt: daysAgo(2) }),
    order({ id: "CMD-2026-0004", userId: ID.ambassador, userName: "Ousmane Gueye", items: [item("PROD-FE-002", 1), item("PROD-ST-004", 2)], paymentMethod: "wave", paymentStatus: "EN_ATTENTE", status: "EN_ATTENTE", shippingAddress: "Quartier Escale, Thiès", region: "Thiès", createdAt: daysAgo(1) }),
    order({ id: "CMD-2026-0005", userId: ID.client, userName: "Awa Ndiaye", items: [item("PROD-ST-004", 1)], paymentMethod: "orange_money", paymentStatus: "SUCCES", status: "EN_PREPARATION", shippingAddress: "Sacré-Cœur 3, villa 45, Dakar", region: "Dakar", createdAt: daysAgo(4) }),
    order({ id: "CMD-2026-0003", userId: ID.partner, userName: "Mariama Diallo", items: [item("PROD-FE-001", 1), item("PROD-FE-004", 4)], paymentMethod: "wave", paymentStatus: "SUCCES", status: "EXPEDIEE", shippingAddress: "Teranga Digital, Mermoz, Dakar", region: "Dakar", createdAt: daysAgo(6) }),
  ];
}

const WEEKLY_SOLUTIONS = [
  { id: "ws-01", weekNumber: 1, title: "Teranga Rendez-vous", codename: "TRV", category: "Santé", problemStatement: "Les cliniques de quartier gèrent les rendez-vous sur papier, avec de longues attentes.", solutionDelivered: "Prise de rendez-vous par WhatsApp et rappel SMS automatique la veille.", technologies: ["Next.js", "WhatsApp Cloud API", "PostgreSQL"], durationDays: 7, status: "LIVRÉ & OPÉRATIONNEL" as const, impactMetric: "-40 % de rendez-vous manqués", image: IMG.solutions, active: true, isPublished: true, featured: true },
  { id: "ws-02", weekNumber: 2, title: "Marché Digital Thiès", codename: "MDT", category: "Commerce", problemStatement: "Les commerçants du marché central n'ont pas de vitrine en ligne.", solutionDelivered: "Catalogue mobile partagé avec paiement Wave et Orange Money.", technologies: ["React", "Wave API", "Cloudinary"], durationDays: 7, status: "LIVRÉ & OPÉRATIONNEL" as const, impactMetric: "120 commerçants inscrits", image: IMG.marketplace, active: true, isPublished: true },
  { id: "ws-03", weekNumber: 3, title: "Suivi Hivernage", codename: "SHV", category: "Agriculture", problemStatement: "Les producteurs manquent d'informations pluviométriques locales.", solutionDelivered: "Alertes météo et conseils de semis par SMS en wolof et en français.", technologies: ["Python", "API météo", "SMS"], durationDays: 7, status: "EN COURS DE SPRINT" as const, impactMetric: "Pilote : 300 producteurs", image: IMG.infra, active: true, isPublished: true },
];

function seedConfig(): Record<string, any> {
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

function seedEnrollments(): MockDbData["enrollments"] {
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
    })
  );
  return out;
}

function seedMissions(): MockDbData["missions"] {
  const awa = { clientId: ID.client, clientName: "Awa Ndiaye", clientPhone: formatPhone("771000001") };
  const mariama = { clientId: ID.partner, clientName: "Mariama Diallo", clientPhone: formatPhone("771000008") };
  const mine = { proId: "PRO-MD-001", proUserId: ID.pro as string | null, category: "Électricité" };
  const open = { proId: null, proUserId: null, category: "Électricité" };
  return [
    { id: "MIS-001", ...mine, ...awa, title: "Remplacement du tableau électrique", description: "Tableau vétuste, disjoncteur qui saute régulièrement.", region: "Dakar", address: "Sacré-Cœur 3, villa 45", budgetFCFA: 85000, status: "NOUVELLE", scheduledAt: inDays(3), createdAt: daysAgo(1) },
    { id: "MIS-002", ...mine, ...mariama, title: "Câblage d'un open space (12 postes)", description: "Prises RJ45 et électriques pour les nouveaux bureaux.", region: "Dakar", address: "Mermoz, Dakar", budgetFCFA: 320000, status: "EN_COURS", scheduledAt: daysAgo(2), createdAt: daysAgo(9) },
    { id: "MIS-003", ...mine, ...awa, title: "Installation de luminaires extérieurs", description: "4 appliques et un détecteur de présence.", region: "Dakar", address: "Sacré-Cœur 3, villa 45", budgetFCFA: 45000, status: "TERMINEE", scheduledAt: daysAgo(30), createdAt: daysAgo(35) },
    { id: "MIS-004", ...mine, ...mariama, title: "Pose d'un onduleur pour la salle serveur", description: "Raccordement d'un onduleur 3 kVA et prises ondulées.", region: "Dakar", address: "Mermoz, Dakar", budgetFCFA: 60000, status: "ACCEPTEE", scheduledAt: inDays(6), createdAt: daysAgo(3) },
    { id: "MIS-005", ...open, clientId: "ext-client-01", clientName: "Boutique Keur Yaye", clientPhone: "+221 77 455 12 30", title: "Dépannage d'une panne générale", description: "Plus de courant dans la boutique depuis ce matin.", region: "Dakar", address: "Marché HLM, Dakar", budgetFCFA: 25000, status: "NOUVELLE", scheduledAt: inDays(1), createdAt: daysAgo(0) },
    { id: "MIS-006", ...open, clientId: "ext-client-02", clientName: "École Les Cajous", clientPhone: "+221 33 820 44 10", title: "Mise aux normes de 6 salles de classe", description: "Remplacement des prises et ajout de disjoncteurs différentiels.", region: "Dakar", address: "Pikine, Dakar", budgetFCFA: 410000, status: "NOUVELLE", scheduledAt: inDays(10), createdAt: daysAgo(2) },
  ];
}

export function buildSeed(): MockDbData {
  const products = seedProducts();
  return {
    version: MOCK_DB_VERSION,
    seededAt: new Date().toISOString(),
    users: seedUsers(),
    profiles: seedProfiles(),
    products,
    courses: seedCourses(),
    enrollments: seedEnrollments(),
    providers: seedProviders(),
    missions: seedMissions(),
    bookings: [
      { id: "RES-002", clientId: ID.partner, clientName: "Mariama Diallo", clientPhone: formatPhone("771000008"), proId: "PRO-003", proName: "Seynabou Diagne", proCategory: "Développement Software", date: inDays(8).slice(0, 10), time: "15:00", region: "Saint-Louis", address: "Visioconférence", description: "Atelier de cadrage d'une application de suivi des ventes.", estimatedFCFA: 60000, status: "CONFIRMEE", createdAt: daysAgo(2) },
      { id: "RES-003", clientId: ID.client, clientName: "Awa Ndiaye", clientPhone: formatPhone("771000001"), proId: "PRO-002", proName: "Abdoulaye Mbaye", proCategory: "Plomberie", date: daysAgo(12).slice(0, 10), time: "09:00", region: "Rufisque", address: "Cité Asecna, Rufisque", description: "Remplacement d'un chauffe-eau.", estimatedFCFA: 35000, status: "TERMINEE", createdAt: daysAgo(15) },
      { id: "RES-001", clientId: ID.client, clientName: "Awa Ndiaye", clientPhone: formatPhone("771000001"), proId: "PRO-MD-001", proName: "Moussa Diop", proCategory: "Électricité", date: inDays(3).slice(0, 10), time: "10:00", region: "Dakar", address: "Sacré-Cœur 3, villa 45", description: "Remplacement du tableau électrique.", estimatedFCFA: 85000, status: "CONFIRMEE", createdAt: daysAgo(1) },
    ],
    quotes: [
      { id: "DEV-2026-0001", userId: ID.client, userName: "Awa Ndiaye", userPhone: formatPhone("771000001"), userEmail: "awa.ndiaye@test.senauratech.sn", userRegion: "Dakar", pole: "SOLUTIONS_NUMERIQUES", serviceTitle: "Site vitrine pour une boutique de tissus", description: "Site de 5 pages avec catalogue et bouton WhatsApp.", region: "Dakar", budgetFCFA: 450000, timeframe: "1 mois", status: "EN_ATTENTE", createdAt: daysAgo(3) },
      { id: "DEV-2026-0002", userId: ID.client, userName: "Awa Ndiaye", userPhone: formatPhone("771000001"), userEmail: "awa.ndiaye@test.senauratech.sn", userRegion: "Dakar", pole: "INFRASTRUCTURES_TECHNIQUES", serviceTitle: "Vidéosurveillance d'un commerce", description: "4 caméras intérieures/extérieures avec accès mobile.", region: "Dakar", budgetFCFA: 500000, status: "PROPOSITION_ENVOYEE", items: [{ description: "Kit 4 caméras IP + NVR", quantity: 1, unitPriceFCFA: 395000, totalFCFA: 395000 }, { description: "Installation et paramétrage", quantity: 1, unitPriceFCFA: 75000, totalFCFA: 75000 }], proposalAmountFCFA: 470000, adminNotes: "Intervention possible sous 5 jours ouvrés.", validUntil: inDays(14), publishedAt: daysAgo(1), clientDecision: "PENDING", assignedExpertName: "Daouda Sarr", assignedExpertPhone: "+221 70 655 32 08", createdAt: daysAgo(8) },
      { id: "DEV-2026-0003", userId: ID.partner, userName: "Mariama Diallo", userPhone: formatPhone("771000008"), userEmail: "mariama.diallo@test.senauratech.sn", userRegion: "Dakar", pole: "CONSEIL", serviceTitle: "Audit de sécurité informatique", description: "Audit du réseau et des postes de 15 collaborateurs.", region: "Dakar", budgetFCFA: 900000, proposalAmountFCFA: 850000, status: "VALIDE", clientDecision: "ACCEPTED", publishedAt: daysAgo(20), createdAt: daysAgo(25) },
    ],
    orders: seedOrders(products),
    tickets: [
      { id: "TCK-001", userId: ID.client, userName: "Awa Ndiaye", subject: "Suivi de ma commande CMD-2026-0002", pole: "BOUTIQUE", priority: "Moyenne", status: "OUVERT", messages: [{ sender: "Awa Ndiaye", text: "Bonjour, quand ma commande sera-t-elle expédiée ?", timestamp: daysAgo(1) }], createdAt: daysAgo(1) },
    ],
    ambassadorApplications: [
      { id: "SAT-AMB-0007", ambassadorCode: "SAT-AMB-0007", userId: ID.ambassador, fullName: "Ousmane Gueye", email: "ousmane.gueye@test.senauratech.sn", phone: formatPhone("771000007"), country: "Sénégal", city: "Thiès", profession: "Commercial terrain", experience: "5 ans de vente B2B", skills: ["Prospection", "Négociation"], contactDomains: ["Entreprises", "Commerces", "Écoles"], motivation: "Accompagner les PME de Thiès dans leur transformation numérique.", commissionRatePercent: 10, tier: "SILVER", status: "VALIDE", createdAt: daysAgo(70), updatedAt: daysAgo(68) },
      { id: "SAT-AMB-0013", fullName: "Babacar Diouf", email: "babacar.diouf@example.sn", phone: "+221 76 330 21 87", country: "Sénégal", city: "Kaolack", profession: "Consultant PME", contactDomains: ["Entreprises", "Commerces"], motivation: "Réseau de 40 commerçants à Kaolack intéressés par la digitalisation.", status: "EN_ATTENTE", createdAt: daysAgo(1) },
      { id: "SAT-AMB-0012", fullName: "Ndèye Fatou Cissé", email: "ndeye.cisse@example.sn", phone: "+221 77 908 44 21", country: "Sénégal", city: "Ziguinchor", profession: "Étudiante en marketing", contactDomains: ["Écoles", "ONG"], motivation: "Faire connaître SEN AURA TECH en Casamance.", status: "EN_ATTENTE", createdAt: daysAgo(2) },
    ],
    prospects: [
      { id: "SAT-P-0001", ambassadorId: "SAT-AMB-0007", ambassadorName: "Ousmane Gueye", ambassadorCode: "SAT-AMB-0007", companyName: "Boulangerie Ndar", contactName: "Saliou Kane", phone: "+221 77 512 33 10", sector: "Commerce", city: "Thiès", clientNeed: "Caisse et gestion de stock", estimatedBudgetFCFA: 600000, status: "PROPOSITION_ENVOYEE", createdAt: daysAgo(20) },
      { id: "SAT-P-0002", ambassadorId: "SAT-AMB-0007", ambassadorName: "Ousmane Gueye", ambassadorCode: "SAT-AMB-0007", companyName: "Collège Les Pédagogues", contactName: "Mme Thiam", phone: "+221 33 951 20 40", sector: "Éducation", city: "Thiès", clientNeed: "Salle informatique et Wi-Fi", estimatedBudgetFCFA: 2500000, status: "PROJET_SIGNE", createdAt: daysAgo(45) },
      { id: "SAT-P-0003", ambassadorId: "SAT-AMB-0007", ambassadorName: "Ousmane Gueye", ambassadorCode: "SAT-AMB-0007", companyName: "Garage Touba Auto", contactName: "Modou Seck", phone: "+221 78 300 11 22", sector: "Automobile", city: "Tivaouane", clientNeed: "Site vitrine", estimatedBudgetFCFA: 350000, status: "NOUVEAU", createdAt: daysAgo(4) },
    ],
    commissions: [
      { id: "COM-0001", ambassadorId: "SAT-AMB-0007", ambassadorName: "Ousmane Gueye", prospectId: "SAT-P-0002", projectName: "Salle informatique", clientName: "Collège Les Pédagogues", projectAmountFCFA: 2400000, commissionRatePercent: 10, commissionAmountFCFA: 240000, status: "COMMISSION_VALIDEE", createdAt: daysAgo(30) },
      { id: "COM-0002", ambassadorId: "SAT-AMB-0007", ambassadorName: "Ousmane Gueye", prospectId: "SAT-P-0001", projectName: "Caisse et stock", clientName: "Boulangerie Ndar", projectAmountFCFA: 600000, commissionRatePercent: 10, commissionAmountFCFA: 60000, status: "EN_ATTENTE_PAIEMENT_CLIENT", createdAt: daysAgo(10) },
    ],
    payouts: [
      { id: "RET-0001", ambassadorId: "SAT-AMB-0007", ambassadorName: "Ousmane Gueye", amountFCFA: 120000, payoutMethod: "WAVE", payoutPhone: formatPhone("771000007"), status: "EN_ATTENTE", requestedAt: daysAgo(3) },
    ],
    partners: [
      { id: "PART-001", userId: ID.partner, companyName: "Teranga Digital SARL", contactName: "Mariama Diallo", phone: formatPhone("771000008"), email: "mariama.diallo@test.senauratech.sn", sector: "Services numériques", city: "Dakar", partnershipType: "Revendeur", status: "VALIDE", createdAt: daysAgo(60) },
      { id: "PART-002", companyName: "Sahel Formation", contactName: "Babacar Niang", phone: "+221 77 640 52 18", email: "contact@sahelformation.sn", sector: "Formation", city: "Kaolack", partnershipType: "Centre de formation", status: "EN_ATTENTE", createdAt: daysAgo(5) },
    ],
    partnerProjects: [
      { id: "PPRJ-001", partnerId: "PART-001", title: "Déploiement Wi-Fi d'un hôtel", clientName: "Hôtel Le Lagon, Saly", amountFCFA: 3200000, commissionFCFA: 256000, status: "PAYE", createdAt: daysAgo(50) },
      { id: "PPRJ-002", partnerId: "PART-001", title: "Site e-commerce pour une coopérative", clientName: "Coopérative Jappoo, Kaolack", amountFCFA: 1450000, commissionFCFA: 116000, status: "LIVRE", createdAt: daysAgo(22) },
      { id: "PPRJ-003", partnerId: "PART-001", title: "Vidéosurveillance de 3 agences", clientName: "Microfinance Sàmm Sa Kaddu", amountFCFA: 2100000, commissionFCFA: 168000, status: "EN_COURS", createdAt: daysAgo(5) },
    ],
    portfolio: [
      { id: "PF-001", proUserId: ID.pro, title: "Rénovation électrique d'une villa à Ngor", description: "Tableau triphasé, 42 points lumineux, mise à la terre.", category: "Électricité", mainMediaUrl: IMG.infra, mainMediaType: "image", galleryImages: [], completedAt: daysAgo(60), createdAt: daysAgo(58) },
      { id: "PF-002", proUserId: ID.pro, title: "Éclairage LED d'un entrepôt à Diamniadio", description: "Remplacement de 80 néons par des LED, économie de 45 %.", category: "Électricité", mainMediaUrl: IMG.solutions, mainMediaType: "image", galleryImages: [], completedAt: daysAgo(120), createdAt: daysAgo(118) },
    ],
    proPayouts: [
      { id: "PRET-001", proUserId: ID.pro, amountFCFA: 150000, method: "WAVE", phone: formatPhone("771000002"), status: "PAYE", requestedAt: daysAgo(25), processedAt: daysAgo(24) },
      { id: "PRET-002", proUserId: ID.pro, amountFCFA: 40000, method: "ORANGE_MONEY", phone: formatPhone("771000002"), status: "EN_ATTENTE", requestedAt: daysAgo(1) },
    ],
    config: { site: seedConfig(), updatedAt: daysAgo(1) },
    auditLog: [],
  };
}
