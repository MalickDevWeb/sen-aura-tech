import { User, Wrench, GraduationCap, Store, ShieldAlert, Users } from "lucide-react";
import { UserRole } from "@/services/api/contracts";

export const ROLE_DESCRIPTIONS: Record<UserRole, { title: string; subtitle: string; icon: any }> = {
  CLIENT: {
    title: "Espace Client & Particulier",
    subtitle: "Suivez vos devis, vos achats en boutique, vos techniciens réservés et vos cours.",
    icon: User,
  },
  PROFESSIONAL: {
    title: "Espace Prestataire / Technicien",
    subtitle: "Gérez vos missions d'intervention sur le terrain, vos plannings et vos revenus.",
    icon: Wrench,
  },
  FORMATEUR: {
    title: "Espace Formateur Academy",
    subtitle: "Gérez vos contenus de cours, vos étudiants inscrits et la délivrance des certificats.",
    icon: GraduationCap,
  },
  VENDEUR: {
    title: "Espace Vendeur Équipements",
    subtitle: "Supervisez vos stocks de matériels informatiques, solaires et vos commandes reçues.",
    icon: Store,
  },
  ADMIN: {
    title: "Supervision Administrateur",
    subtitle: "Backoffice global de gestion de la plateforme, des statistiques et des utilisateurs.",
    icon: ShieldAlert,
  },
  AMBASSADOR: {
    title: "Espace Ambassadeur & Apporteur d'Affaires",
    subtitle: "Gérez vos prospects, vos projets apportés, votre catalogue et vos commissions.",
    icon: Users,
  },
};
