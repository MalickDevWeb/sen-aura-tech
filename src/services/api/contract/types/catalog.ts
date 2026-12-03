/** DTO des services, devis, pros, réservations, produits, formations, commandes, tickets et contenus. */
export type PoleType =
  "SOLUTIONS_NUMERIQUES" | "INFRASTRUCTURES_TECHNIQUES" | "CONSEIL" | "ACADEMY" | "MARKETPLACE" | "BOUTIQUE";

export interface ServiceDTO {
  id: string;
  pole: PoleType;
  title: string;
  description: string;
  iconName: string;
  tags: string[];
  startingPriceFCFA?: number;
  popular?: boolean;
}

export interface QuoteItemDTO {
  description: string;
  quantity: number;
  unitPriceFCFA: number;
  totalFCFA: number;
}

export interface QuoteRequestDTO {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  userEmail?: string;
  userRegion?: string;
  pole: PoleType;
  serviceTitle: string;
  description: string;
  region: string;
  budgetFCFA?: number;
  options?: string[];
  timeframe?: string;
  items?: QuoteItemDTO[];
  proposalAmountFCFA?: number;
  adminNotes?: string;
  assignedExpertName?: string;
  assignedExpertPhone?: string;
  validUntil?: string;
  publishedAt?: string;
  clientDecision?: "ACCEPTED" | "REJECTED" | "PENDING";
  clientNotes?: string;
  status: "EN_ATTENTE" | "EN_ETUDE" | "PROPOSITION_ENVOYEE" | "VALIDE" | "REFUSE";
  createdAt: string;
}

export interface ProfessionalDTO {
  id: string;
  fullName: string;
  category:
    | "Plomberie"
    | "Électricité"
    | "Développement Software"
    | "Réseau & Fibre"
    | "Vidéosurveillance"
    | "Mécanique Auto"
    | "Comptabilité"
    | "Droit / Juridique"
    | "Architecture"
    | "Climatisation";
  region: string;
  phone: string;
  avatar: string;
  rating: number;
  reviewsCount: number;
  hourlyRateFCFA: number;
  verified: boolean;
  skills: string[];
  bio: string;
  completedJobs: number;
  available: boolean;
}

export interface BookingDTO {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  proId: string;
  proName: string;
  proCategory: string;
  date: string;
  time: string;
  region: string;
  address: string;
  description: string;
  estimatedFCFA: number;
  status: "EN_ATTENTE" | "CONFIRMEE" | "EN_COURS" | "TERMINEE" | "ANNULEE";
  createdAt: string;
}

export interface ProductDTO {
  id: string;
  name: string;
  category:
    | "Ordinateurs"
    | "Serveurs & Réseaux"
    | "Vidéosurveillance & Alarme"
    | "Solaire & Énergie"
    | "Téléphonie & Tablettes"
    | "Logiciels & Licences"
    | string;
  brand: string;
  priceFCFA: number;
  stock: number;
  image: string;
  mediaType?: "image" | "video";
  mainMediaUrl?: string;
  galleryImages?: string[]; // Up to 3 optional photo URLs stored on Cloudinary
  videoUrl?: string;
  description: string;
  specs: Record<string, string>;
  featured?: boolean;
  vendorId?: string;
  vendorName?: string;
  createdAt?: string;
}

export interface CourseDTO {
  id: string;
  title: string;
  category:
    | "Informatique & Dev"
    | "Intelligence Artificielle"
    | "Cloud & DevOps"
    | "Infrastructures & Sécurité"
    | "Gestion & Entrepreneuriat";
  instructorName: string;
  instructorAvatar: string;
  level: "Débutant" | "Intermédiaire" | "Avancé" | "Tous niveaux";
  durationHours: number;
  priceFCFA: number;
  rating: number;
  studentsEnrolled: number;
  thumbnail: string;
  lessonsCount: number;
  certificateProvided: boolean;
}

export interface CartItemDTO {
  product: ProductDTO;
  quantity: number;
}

export interface OrderDTO {
  id: string;
  userId: string;
  userName: string;
  items: CartItemDTO[];
  totalFCFA: number;
  paymentMethod: "wave" | "orange_money" | "free_money" | "card";
  paymentStatus: "SUCCES" | "EN_ATTENTE" | "ECHEC";
  shippingAddress: string;
  region: string;
  createdAt: string;
}

export interface TicketDTO {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  pole: PoleType;
  priority: "Basse" | "Moyenne" | "Haute" | "Urgente";
  status: "OUVERT" | "EN_COURS" | "RESOLU";
  messages: { sender: string; text: string; timestamp: string }[];
  createdAt: string;
}

export interface ProgramDTO {
  id: string;
  title: string;
  slug?: string;
  description?: string;
  category?: string;
  status: "ACTIF" | "INACTIF" | "TERMINE" | "BROUILLON";
  isFlagship?: boolean;
  isDraft?: boolean;
  sprintDurationDays?: number;
  startDate?: string;
  endDate?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt?: string;
}

export interface SolutionDTO {
  id: string;
  programId?: string;
  title: string;
  slug?: string;
  description?: string;
  category?: string;
  status: "LIVRE" | "EN_COURS" | "BROUILLON" | "EN_TEST";
  sprintNumber?: number;
  impactMetric?: string;
  metrics?: Record<string, any>;
  stackTech?: string[];
  imageUrl?: string;
  demoUrl?: string;
  isPublished?: boolean;
  isDraft?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ChallengeDTO {
  id: string;
  title: string;
  description?: string;
  submittedByName?: string;
  submittedByEmail?: string;
  submittedByPhone?: string;
  sector?: string;
  city?: string;
  estimatedBudgetFCFA?: number;
  status: "EN_ATTENTE" | "SELECTIONNE" | "REFUSE" | "EN_COURS";
  isPublished?: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt?: string;
}

export interface PublicationDTO {
  id: string;
  title: string;
  body?: string;
  type: "SOLUTION" | "PROGRAMME" | "CHALLENGE" | "PUB";
  programId?: string;
  solutionId?: string;
  challengeId?: string;
  mediaUrl?: string;
  mediaType?: string;
  callToAction?: string;
  targetUrl?: string;
  isActive?: boolean;
  isDraft?: boolean;
  publishedAt?: string;
  createdAt: string;
  updatedAt?: string;
}
