/**
 * Sélecteur d'espace (Client, Vendeur, Prestataire, Formateur…) d'un compte unique :
 * bouton compact dans la barre du tableau de bord, liste des profils dans une Dialog.
 */
import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronDown,
  User,
  ShoppingBag,
  Briefcase,
  GraduationCap,
  ShieldCheck,
  Users,
  Plus,
  Check,
  ArrowRight,
  Loader2,
  Handshake,
} from "lucide-react";
import { setPartnerSpace, usePartnerSpace } from "@/shared/state/partner-space";
import { store } from "@/shared/state/store";
import { ProfileType } from "@/services/api/contracts";
import { PROFILES_METADATA } from "@/config/profilesConfig";
import { eventBus, EVENTS } from "@/shared/state/event-bus";
import { Badge, Button, Dialog, Notice } from "@/shared/ui";

interface ProfileSwitcherProps {
  onOpenActivationModal?: (initialProfile?: ProfileType) => void;
  compact?: boolean;
  /** Conservé pour compatibilité (l'ancienne liste déroulante) */
  align?: "left" | "right";
  className?: string;
  /** Compte relié à une fiche partenaire : affiche l'Espace Partenaire dans la liste */
  partnerAvailable?: boolean;
  onOpenPartner?: () => void;
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  CLIENT: User,
  VENDEUR: ShoppingBag,
  PROFESSIONAL: Briefcase,
  FORMATEUR: GraduationCap,
  AMBASSADOR: Users,
  ADMIN: ShieldCheck,
};

const SUB_LABEL: Record<string, string> = {
  TRIAL: "Essai gratuit",
  ACTIVE: "Actif",
  PENDING_PAYMENT: "En attente de validation",
  EXPIRED: "Expiré",
};

export const ProfileSwitcher: React.FC<ProfileSwitcherProps> = ({
  onOpenActivationModal,
  compact = false,
  className = "",
  partnerAvailable = false,
  onOpenPartner,
}) => {
  const partnerOn = usePartnerSpace();
  const [open, setOpen] = useState(false);
  const [currentRole, setCurrentRole] = useState<ProfileType>((store.currentUser.role as ProfileType) || "CLIENT");
  const [switching, setSwitching] = useState<ProfileType | null>(null);
  const [error, setError] = useState("");
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const a = eventBus.subscribe(EVENTS.ROLE_CHANGED, (r) => setCurrentRole(r as ProfileType));
    const b = eventBus.subscribe("PROFILE_SWITCHED", (r) => setCurrentRole(r as ProfileType));
    return () => {
      a();
      b();
    };
  }, []);

  const profiles = store.currentUser.profiles || {};
  const inPartner = partnerAvailable && partnerOn && currentRole === "CLIENT";
  const meta = inPartner ? { title: "Partenaire" } : PROFILES_METADATA[currentRole] || PROFILES_METADATA.CLIENT;
  const CurrentIcon = inPartner ? Handshake : (ICONS[currentRole] ?? User);

  const roles: ProfileType[] = ["CLIENT", "VENDEUR", "PROFESSIONAL", "FORMATEUR"];
  if (store.currentUser.role === "ADMIN" || store.currentUser.id === "admin") roles.push("ADMIN");
  if (store.currentUser.role === "AMBASSADOR" || profiles.AMBASSADOR) roles.push("AMBASSADOR");

  const activate = (role?: ProfileType) => {
    setOpen(false);
    onOpenActivationModal?.(role);
  };

  const handleSwitch = async (role: ProfileType) => {
    setPartnerSpace(false);
    if (role === currentRole) {
      setOpen(false);
      return;
    }
    setSwitching(role);
    setError("");
    const ok = await store.switchProfile(role).catch(() => false);
    setSwitching(null);
    if (ok) setOpen(false);
    else
      setError(
        "Ce profil n'est pas encore actif : il sera accessible dès la validation de son abonnement par l'équipe SEN AURA TECH.",
      );
  };

  const statusText = (role: ProfileType) => {
    if (role === "CLIENT") return "Gratuit";
    const sub = profiles[role]?.subscription;
    return sub?.status
      ? `${sub.planName ? `${sub.planName} · ` : ""}${SUB_LABEL[sub.status] ?? sub.status}`
      : "Non activé";
  };

  return (
    <div className={`w-full ${className}`}>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        aria-haspopup="dialog"
        className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-ink-200 bg-white px-3 py-2 text-left transition-colors hover:border-navy-900"
        title="Changer d'espace"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-100 text-gold-700">
            <CurrentIcon className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-bold text-navy-900">{meta.title}</span>
            {!compact && (
              <span className="block truncate text-[12px] text-ink-500">
                {inPartner ? "Partenaire officiel" : statusText(currentRole)}
              </span>
            )}
          </span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" />
      </button>

      <Dialog
        open={open}
        onClose={close}
        title="Changer d'espace"
        description={`Un seul compte pour tous vos profils : ${store.currentUser.fullName || ""}`}
        footer={
          onOpenActivationModal && (
            <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => activate()}>
              Activer un nouveau profil pro
            </Button>
          )
        }
      >
        {error && (
          <Notice tone="error" className="mb-3">
            {error}
          </Notice>
        )}
        <ul className="space-y-2">
          {roles.map((role) => {
            const m = PROFILES_METADATA[role];
            const Icon = ICONS[role] ?? User;
            const active = currentRole === role && !inPartner;
            const created = role === "CLIENT" || !!profiles[role]?.active;
            const requested = !created && !!profiles[role]?.subscription;
            return (
              <li key={role}>
                <button
                  type="button"
                  onClick={() => {
                    if (active) close();
                    else if (role === currentRole) void handleSwitch(role);
                    else if (created || requested) void handleSwitch(role);
                    else activate(role);
                  }}
                  disabled={switching !== null}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors disabled:cursor-default ${
                    active
                      ? "border-navy-900 bg-navy-50"
                      : created
                        ? "border-ink-100 bg-white hover:bg-ink-50"
                        : "border-dashed border-ink-200 bg-white hover:bg-ink-50"
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${active ? "bg-navy-900 text-gold-500" : "bg-ink-100 text-navy-700"}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-navy-900">{m?.title || role}</span>
                    <span className="block truncate text-[12.5px] text-ink-600">{statusText(role)}</span>
                  </span>
                  {switching === role ? (
                    <Loader2 className="h-4 w-4 animate-spin text-navy-900" aria-hidden="true" />
                  ) : active ? (
                    <Badge tone="navy">
                      <Check className="h-3 w-3" /> Actif
                    </Badge>
                  ) : created ? (
                    <span className="flex items-center gap-1 text-[13px] font-semibold text-navy-900">
                      Ouvrir <ArrowRight className="h-4 w-4" />
                    </span>
                  ) : requested ? (
                    <Badge tone="warning">En attente</Badge>
                  ) : (
                    <Badge tone="gold">
                      <Plus className="h-3 w-3" /> Activer
                    </Badge>
                  )}
                </button>
              </li>
            );
          })}
          {partnerAvailable && (
            <li>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (!inPartner) onOpenPartner?.();
                }}
                aria-current={inPartner ? "true" : undefined}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${inPartner ? "border-navy-900 bg-navy-50" : "border-ink-100 bg-white hover:bg-ink-50"}`}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${inPartner ? "bg-navy-900 text-gold-500" : "bg-ink-100 text-navy-700"}`}
                >
                  <Handshake className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-bold text-navy-900">Partenaire</span>
                  <span className="block truncate text-[12.5px] text-ink-600">
                    Badge, projets apportés, commissions
                  </span>
                </span>
                {inPartner ? (
                  <Badge tone="navy">
                    <Check className="h-3 w-3" /> Actif
                  </Badge>
                ) : (
                  <span className="flex items-center gap-1 text-[13px] font-semibold text-navy-900">
                    Ouvrir <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </button>
            </li>
          )}
        </ul>
      </Dialog>
    </div>
  );
};
