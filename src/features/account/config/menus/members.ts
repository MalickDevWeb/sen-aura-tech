/** Menus des espaces connectés : client, prestataire pro et formateur. */
import {
  Briefcase,
  Calendar,
  CreditCard,
  FileText,
  GraduationCap,
  ImagePlus,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Plus,
  PlusCircle,
  ShieldCheck,
  ShoppingBag,
  Star,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import type { RoleMenuConfig } from "./types";

export const CLIENT_MENU: RoleMenuConfig = {
  mobileTabs: [
    { id: "overview", label: "Accueil" },
    { id: "quotes", label: "Devis" },
    { id: "orders", label: "Commandes" },
    { id: "courses", label: "Formations" },
  ],
  spaceLabel: "Espace Client",
  roleLabel: "Client",
  items: [
    { id: "overview", label: "Tableau de bord", icon: LayoutDashboard },
    { id: "quotes", label: "Mes devis", icon: FileText },
    { id: "orders", label: "Mes commandes", icon: ShoppingBag },
    { id: "bookings", label: "Techniciens réservés", icon: Calendar },
    { id: "courses", label: "Mes formations", icon: GraduationCap },
    { id: "payments", label: "Mes paiements", icon: Wallet },
    { id: "invoices", label: "Factures & documents", icon: CreditCard },
    { id: "messages", label: "Messages & support", icon: MessageSquare },
    { id: "reviews", label: "Mes avis", icon: Star },
    { id: "security", label: "Sécurité du compte", icon: ShieldCheck },
  ],
  secondary: [
    { id: "action:activate_pro", label: "Activer un profil pro", icon: Plus },
    { id: "action:ambassador", label: "Espace ambassadeur", icon: Users },
  ],
};
export const PROFESSIONAL_MENU: RoleMenuConfig = {
  mobileTabs: [
    { id: "overview", label: "Accueil" },
    { id: "missions", label: "Demandes" },
    { id: "active", label: "En cours" },
    { id: "payouts", label: "Portefeuille" },
  ],
  spaceLabel: "Espace Prestataire Pro",
  roleLabel: "Prestataire Pro",
  items: [
    { id: "overview", label: "Tableau de bord", icon: LayoutDashboard },
    { id: "missions", label: "Demandes disponibles", icon: Briefcase },
    { id: "bookings", label: "Réservations", icon: Calendar },
    { id: "active", label: "Interventions en cours", icon: Wrench },
    { id: "portfolio", label: "Publier un service", icon: ImagePlus },
    { id: "payouts", label: "Portefeuille Wave / OM", icon: Wallet },
    { id: "profile", label: "Profil certifié & zones", icon: MapPin },
    { id: "reviews", label: "Avis clients", icon: Star },
  ],
};
export const FORMATEUR_MENU: RoleMenuConfig = {
  mobileTabs: [
    { id: "courses", label: "Formations" },
    { id: "students", label: "Inscrits" },
    { id: "assignments", label: "Publier" },
    { id: "earnings", label: "Honoraires" },
  ],
  spaceLabel: "Espace Formateur Academy",
  roleLabel: "Formateur",
  items: [
    { id: "courses", label: "Mes formations", icon: GraduationCap },
    { id: "students", label: "Inscrits & certifications", icon: Users },
    { id: "assignments", label: "Publier un module", icon: PlusCircle },
    { id: "earnings", label: "Portefeuille & honoraires", icon: TrendingUp, match: ["royalties"] },
    { id: "profile", label: "Profil formateur", icon: UserCheck },
    { id: "reviews", label: "Avis clients", icon: Star },
  ],
};
