/**
 * Menus des espaces connectés — UNE configuration par rôle, rendue par le DashboardLayout partagé.
 * Ajouter / renommer / réordonner une entrée = modifier ce fichier, pas un composant.
 *
 * `items`     : onglets de l'espace (id = identifiant d'onglet utilisé par le tableau de bord du rôle)
 * `secondary` : raccourcis-actions (id préfixé « action: », traités par DashboardPage)
 * Les badges (compteurs) sont ajoutés à l'exécution avec des données réelles : voir `withBadges`.
 */
import {
  LayoutDashboard,
  FileText,
  ShoppingBag,
  Calendar,
  GraduationCap,
  CreditCard,
  MessageSquare,
  ShieldCheck,
  Plus,
  Users,
  Briefcase,
  Wrench,
  ImagePlus,
  Wallet,
  MapPin,
  PlusCircle,
  TrendingUp,
  UserCheck,
  Package,
  Store,
  Server,
  Headphones,
  Settings,
  ShieldAlert,
  Target,
  DollarSign,
  Share2,
  Trophy,
  ExternalLink,
  LogOut,
  LayoutGrid,
  Handshake,
  BadgeCheck,
  FolderKanban,
  Power,
  Star,
  ShieldQuestion,
} from "lucide-react";
import type { DashboardMenuItem } from "@/shared/layouts/dashboard/DashboardLayout";
import type { UserRole } from "@/services/api/contracts";

export type MenuAction =
  | "action:activate_pro"
  | "action:ambassador"
  | "action:ambassador_page"
  | "action:leave_ambassador"
  | "action:partner"
  | "action:leave_partner";

export interface RoleMenuConfig {
  /** Libellé de l'espace (barre supérieure) */
  spaceLabel: string;
  /** Libellé du rôle sous le nom de l'utilisateur */
  roleLabel: string;
  items: DashboardMenuItem[];
  secondary?: DashboardMenuItem[];
  /**
   * Mobile et tablette : les 4 onglets de la barre inférieure (identifiants d'`items`, libellé court en option).
   * Un 5e bouton « Plus » ouvre le menu complet. Sur ordinateur, la barre latérale reste seule.
   */
  mobileTabs?: { id: string; label: string }[];
}

export const ROLE_MENUS: Record<UserRole, RoleMenuConfig> = {
  CLIENT: {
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
      { id: "invoices", label: "Mes factures", icon: CreditCard },
      { id: "messages", label: "Messages & support", icon: MessageSquare },
      { id: "reviews", label: "Mes avis", icon: Star },
      { id: "security", label: "Sécurité du compte", icon: ShieldCheck },
    ],
    secondary: [
      { id: "action:activate_pro", label: "Activer un profil pro", icon: Plus },
      { id: "action:ambassador", label: "Espace ambassadeur", icon: Users },
    ],
  },
  PROFESSIONAL: {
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
  },
  FORMATEUR: {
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
  },
  VENDEUR: {
    mobileTabs: [
      { id: "stock", label: "Produits" },
      { id: "orders", label: "Commandes" },
      { id: "analytics", label: "Ventes" },
      { id: "profile", label: "Boutique" },
    ],
    spaceLabel: "Espace Vendeur",
    roleLabel: "Vendeur",
    items: [
      { id: "stock", label: "Produits & stocks", icon: Package, match: ["catalog"] },
      { id: "add_product", label: "Publier un produit", icon: PlusCircle },
      { id: "orders", label: "Commandes reçues", icon: ShoppingBag },
      { id: "analytics", label: "Ventes & analytics", icon: TrendingUp, match: ["payouts"] },
      { id: "profile", label: "Fiche boutique", icon: Store },
      { id: "reviews", label: "Avis clients", icon: Star },
    ],
  },
  ADMIN: {
    mobileTabs: [
      { id: "overview", label: "Accueil" },
      { id: "quotes", label: "Devis" },
      { id: "users", label: "Comptes" },
      { id: "support", label: "Support" },
    ],
    spaceLabel: "Administration",
    roleLabel: "Administrateur",
    items: [
      { id: "overview", label: "Tableau de bord", icon: LayoutDashboard },
      { id: "control", label: "Pilotage du site", icon: Power },
      { id: "quotes", label: "Devis & projets", icon: FileText },
      { id: "users", label: "Comptes & rôles", icon: Users },
      { id: "reliability", label: "Avis & fiabilité", icon: ShieldQuestion },
      { id: "spaces", label: "Parcourir les espaces", icon: LayoutGrid },
      { id: "ambassadors", label: "Ambassadeurs", icon: Users },
      { id: "partners", label: "Partenaires", icon: Handshake },
      { id: "store", label: "Boutique & ventes", icon: ShoppingBag, match: ["shop"] },
      { id: "academy", label: "Academy & cours", icon: GraduationCap },
      { id: "logs", label: "Logs & métriques", icon: Server },
      { id: "missions", label: "Interventions & missions", icon: Wrench },
      { id: "support", label: "Support", icon: Headphones },
      { id: "settings", label: "Paramètres", icon: Settings },
      { id: "security", label: "Sécurité & pare-feu", icon: ShieldAlert },
    ],
  },
  AMBASSADOR: {
    mobileTabs: [
      { id: "overview", label: "Accueil" },
      { id: "prospects", label: "Prospects" },
      { id: "commissions", label: "Commissions" },
      { id: "profile", label: "QR code" },
    ],
    spaceLabel: "Espace Ambassadeur",
    roleLabel: "Ambassadeur",
    items: [
      { id: "overview", label: "Tableau de bord", icon: LayoutDashboard },
      { id: "profile", label: "Profil & QR code", icon: UserCheck },
      { id: "catalog", label: "Catalogue solutions", icon: ShoppingBag },
      { id: "prospects", label: "Mes prospects", icon: Target },
      { id: "projects", label: "Mes projets signés", icon: Briefcase },
      { id: "commissions", label: "Mes commissions", icon: DollarSign },
      { id: "kit", label: "Kit marketing", icon: Share2 },
      { id: "leaderboard", label: "Classement réseau", icon: Trophy },
    ],
    secondary: [
      { id: "action:ambassador_page", label: "Page de présentation", icon: ExternalLink },
      { id: "action:leave_ambassador", label: "Quitter l'espace", icon: LogOut },
    ],
  },
};

/** Ajoute des compteurs (données réelles) aux entrées ; 0 / undefined = pas de badge. */
export function withBadges(
  items: DashboardMenuItem[],
  badges: Record<string, number | undefined>,
): DashboardMenuItem[] {
  return items.map((item) => {
    const n = badges[item.id];
    return n ? { ...item, badge: n } : item;
  });
}

/** Espace Partenaire (compte relié à une fiche partenaire) — ouvert depuis le sélecteur d'espace ou le menu Client. */
export const PARTNER_MENU: RoleMenuConfig = {
  mobileTabs: [
    { id: "overview", label: "Accueil" },
    { id: "projects", label: "Projets" },
    { id: "payouts", label: "Commissions" },
    { id: "badge", label: "Badge" },
  ],
  spaceLabel: "Espace Partenaire",
  roleLabel: "Partenaire officiel",
  items: [
    { id: "overview", label: "Tableau de bord", icon: LayoutDashboard },
    { id: "badge", label: "Mon badge partenaire", icon: BadgeCheck },
    { id: "projects", label: "Mes projets", icon: FolderKanban },
    { id: "payouts", label: "Commissions & retraits", icon: Wallet },
    { id: "security", label: "Sécurité du compte", icon: ShieldCheck },
  ],
  secondary: [{ id: "action:leave_partner", label: "Espace client", icon: LogOut }],
};

/** Raccourci ajouté au menu Client d'un compte partenaire */
export const PARTNER_SHORTCUT: DashboardMenuItem = {
  id: "action:partner",
  label: "Espace partenaire",
  icon: Handshake,
};
