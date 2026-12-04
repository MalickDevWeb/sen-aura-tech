/** Données de démo : produits et formations. */
import { type MockCourse, type MockProduct } from "../db";
import { ID, IMG, daysAgo } from "./helpers";
import { withDemoReviewsCount } from "./product-reviews";

export function product(
  p: Omit<MockProduct, "image" | "mainMediaUrl" | "mediaType" | "galleryImages" | "status" | "featured"> & {
    image: string;
    featured?: boolean;
  },
): MockProduct {
  return { mediaType: "image", mainMediaUrl: p.image, galleryImages: [], status: "PUBLIE", featured: false, ...p };
}

export function seedProducts(): MockProduct[] {
  const v1 = { ownerId: ID.vendor1, vendorId: ID.vendor1, vendorName: "Sall Tech Store" };
  const v2 = { ownerId: ID.vendor2, vendorId: ID.vendor2, vendorName: "Fall Énergie Solaire" };
  return withDemoReviewsCount([
    product({
      id: "PROD-ST-001",
      ...v1,
      name: "Ordinateur portable HP ProBook 450 G10",
      category: "Ordinateurs",
      brand: "HP",
      priceFCFA: 545000,
      stock: 12,
      image: IMG.boutique,
      description: 'Intel Core i5 13e gén., 16 Go RAM, SSD 512 Go, écran 15,6" Full HD. Garantie 12 mois.',
      specs: { Processeur: "Intel Core i5-1335U", Mémoire: "16 Go DDR4", Stockage: "SSD 512 Go", Écran: '15,6" FHD' },
      featured: true,
      rating: 4.7,
      createdAt: daysAgo(60),
    }),
    product({
      id: "PROD-ST-002",
      ...v1,
      name: "Samsung Galaxy A55 5G 256 Go",
      category: "Téléphonie & Tablettes",
      brand: "Samsung",
      priceFCFA: 289000,
      stock: 20,
      image: IMG.marketplace,
      description: 'Écran Super AMOLED 6,6", triple capteur 50 Mpx, double SIM compatible Orange, Free et Expresso.',
      specs: { Stockage: "256 Go", RAM: "8 Go", Batterie: "5000 mAh" },
      rating: 4.6,
      createdAt: daysAgo(55),
    }),
    product({
      id: "PROD-ST-003",
      ...v1,
      name: "Routeur Wi-Fi 6 TP-Link Archer AX55",
      category: "Serveurs & Réseaux",
      brand: "TP-Link",
      priceFCFA: 69000,
      stock: 35,
      image: IMG.network,
      description: "Wi-Fi 6 double bande jusqu'à 3 Gbit/s, idéal pour bureaux et domiciles fibrés.",
      specs: { Norme: "802.11ax", Ports: "4 × Gigabit LAN" },
      rating: 4.5,
      createdAt: daysAgo(40),
    }),
    product({
      id: "PROD-ST-004",
      ...v1,
      name: "Licence Microsoft 365 Business Standard (1 an)",
      category: "Logiciels & Licences",
      brand: "Microsoft",
      priceFCFA: 98000,
      stock: 100,
      image: IMG.code,
      description: "Word, Excel, Teams, Outlook et 1 To OneDrive par utilisateur. Activation sous 24 h.",
      specs: { Durée: "12 mois", Utilisateurs: "1" },
      rating: 4.8,
      createdAt: daysAgo(30),
    }),
    product({
      id: "PROD-FE-001",
      ...v2,
      name: "Kit solaire autonome 3 kWc avec batterie lithium",
      category: "Solaire & Énergie",
      brand: "Jinko / Victron",
      priceFCFA: 2150000,
      stock: 5,
      image: IMG.infra,
      description:
        "6 panneaux 500 W, onduleur hybride 5 kVA, batterie lithium 5 kWh. Installation possible à Thiès et Dakar.",
      specs: { Puissance: "3 kWc", Batterie: "Lithium 5 kWh", Onduleur: "Hybride 5 kVA" },
      featured: true,
      rating: 4.9,
      createdAt: daysAgo(50),
    }),
    product({
      id: "PROD-FE-002",
      ...v2,
      name: "Onduleur hybride 5 kVA MPPT",
      category: "Solaire & Énergie",
      brand: "Must",
      priceFCFA: 465000,
      stock: 9,
      image: IMG.solutions,
      description: "Onduleur pur sinus avec régulateur MPPT 80 A, compatible batteries plomb et lithium.",
      specs: { Puissance: "5 kVA", Régulateur: "MPPT 80 A" },
      rating: 4.4,
      createdAt: daysAgo(45),
    }),
    product({
      id: "PROD-FE-003",
      ...v2,
      name: "Kit vidéosurveillance 4 caméras IP PoE",
      category: "Vidéosurveillance & Alarme",
      brand: "Hikvision",
      priceFCFA: 395000,
      stock: 14,
      image: IMG.conseil,
      description: "4 caméras 4 Mpx vision nocturne, enregistreur NVR 1 To, consultation à distance sur smartphone.",
      specs: { Caméras: "4 × 4 Mpx", Stockage: "1 To" },
      rating: 4.6,
      createdAt: daysAgo(35),
    }),
    product({
      id: "PROD-FE-004",
      ...v2,
      name: "Lampadaire solaire LED 100 W",
      category: "Solaire & Énergie",
      brand: "SunLight",
      priceFCFA: 85000,
      stock: 40,
      image: IMG.infra,
      description: "Éclairage public ou de cour, détecteur de mouvement, autonomie 3 nuits.",
      specs: { Puissance: "100 W", Autonomie: "3 nuits" },
      rating: 4.3,
      createdAt: daysAgo(20),
    }),
  ]);
}

export function course(
  c: Omit<
    MockCourse,
    "instructor" | "duration" | "studentsCount" | "status" | "instructorAvatar" | "certificateProvided"
  > & { status?: MockCourse["status"] },
): MockCourse {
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

export function seedCourses(): MockCourse[] {
  const t1 = { ownerId: ID.trainer1, instructorName: "Aminata Sy" };
  const t2 = { ownerId: ID.trainer2, instructorName: "Cheikh Ba" };
  return [
    course({
      id: "CRS-AS-001",
      ...t1,
      title: "Développement Web moderne avec React & Next.js",
      category: "Informatique & Dev",
      level: "Intermédiaire",
      durationHours: 36,
      priceFCFA: 75000,
      rating: 4.8,
      studentsEnrolled: 214,
      thumbnail: IMG.code,
      lessonsCount: 42,
      description: "Construisez des applications web rapides et accessibles, du composant au déploiement.",
    }),
    course({
      id: "CRS-AS-002",
      ...t1,
      title: "Python pour l'analyse de données",
      category: "Intelligence Artificielle",
      level: "Débutant",
      durationHours: 24,
      priceFCFA: 55000,
      rating: 4.7,
      studentsEnrolled: 167,
      thumbnail: IMG.academy,
      lessonsCount: 30,
      description: "Pandas, visualisation et premiers modèles, avec des jeux de données sénégalais.",
    }),
    course({
      id: "CRS-CB-001",
      ...t2,
      title: "Cybersécurité essentielle pour les PME",
      category: "Infrastructures & Sécurité",
      level: "Tous niveaux",
      durationHours: 18,
      priceFCFA: 60000,
      rating: 4.9,
      studentsEnrolled: 98,
      thumbnail: IMG.network,
      lessonsCount: 22,
      description: "Sécuriser postes, messagerie et paiements mobiles ; plan de réponse aux incidents.",
    }),
    course({
      id: "CRS-CB-002",
      ...t2,
      title: "Installation fibre optique et réseaux d'entreprise",
      category: "Infrastructures & Sécurité",
      level: "Avancé",
      durationHours: 40,
      priceFCFA: 120000,
      rating: 4.6,
      studentsEnrolled: 61,
      thumbnail: IMG.infra,
      lessonsCount: 35,
      description: "Soudure, tests réflectométriques, baies de brassage et VLAN, avec travaux pratiques.",
    }),
    course({
      id: "CRS-CB-003",
      ...t2,
      title: "Administration Linux et cloud (brouillon)",
      category: "Cloud & DevOps",
      level: "Intermédiaire",
      durationHours: 28,
      priceFCFA: 90000,
      rating: 0,
      studentsEnrolled: 0,
      thumbnail: IMG.solutions,
      lessonsCount: 12,
      description: "Formation en préparation.",
      status: "BROUILLON",
    }),
  ];
}
