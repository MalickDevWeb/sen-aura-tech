import type React from "react";
import { User, ShoppingBag, Briefcase, GraduationCap, ShieldCheck, Users } from "lucide-react";

export const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  CLIENT: User,
  VENDEUR: ShoppingBag,
  PROFESSIONAL: Briefcase,
  FORMATEUR: GraduationCap,
  AMBASSADOR: Users,
  ADMIN: ShieldCheck,
};

export const SUB_LABEL: Record<string, string> = {
  TRIAL: "Essai gratuit",
  ACTIVE: "Actif",
  PENDING_PAYMENT: "En attente de validation",
  EXPIRED: "Expiré",
};
