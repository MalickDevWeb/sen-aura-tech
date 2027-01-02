/** DTO des produits, formations, panier, commandes et tickets. */
import type { PoleType } from "./services";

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
  /** Note moyenne des avis publiés (0 à 5, une décimale) ; absente si aucun avis. */
  rating?: number;
  /** Nombre d'avis publiés ; absent si aucun avis. */
  reviewsCount?: number;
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
  /** Lien d'invitation WhatsApp de la formation, s'il est configuré. */
  whatsappGroupUrl?: string;
  /** Supports complémentaires (images) affichés en galerie dans la fiche formation. */
  attachmentImages?: string[];
  lessonsCount: number;
  certificateProvided: boolean;
  /** Présentation de la formation (fiche publique). */
  description?: string;
  /** Durée affichée (« 36 h », « 4 semaines ») ; à défaut l'écran se rabat sur `durationHours`. */
  duration?: string;
  /** Modules / chapitres, dans l'ordre (« Programme » de la fiche publique). */
  curriculum?: string[];
  /** Titre du formateur sous son nom (« Formatrice certifiée »…), si le serveur le fournit. */
  instructorRole?: string;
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
