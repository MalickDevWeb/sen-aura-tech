/**
 * Sélecteur d'espace (Client, Vendeur, Prestataire, Formateur…) d'un compte unique :
 * bouton compact dans la barre du tableau de bord, liste des profils dans une Dialog.
 */
import React, { useCallback, useEffect, useState } from "react";
import { ChevronDown, User, Plus, Handshake } from "lucide-react";
import { setPartnerSpace, usePartnerSpace } from "@/shared/state/partner-space";
import { store } from "@/shared/state/store";
import type { ProfileType } from "@/services/api/contracts";
import { PROFILES_METADATA } from "@/config/profilesConfig";
import { eventBus, EVENTS } from "@/shared/state/event-bus";
import { Button, Dialog, Notice } from "@/shared/ui";
import { ICONS, SUB_LABEL } from "./constants";
import { PartnerOption, ProfileRoleOption } from "./ProfileOptions";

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
            const active = currentRole === role && !inPartner;
            const created = role === "CLIENT" || !!profiles[role]?.active;
            const requested = !created && !!profiles[role]?.subscription;
            return (
              <ProfileRoleOption
                key={role}
                role={role}
                active={active}
                created={created}
                requested={requested}
                switching={switching}
                statusText={statusText(role)}
                onClick={() => {
                  if (active) close();
                  else if (role === currentRole) void handleSwitch(role);
                  else if (created || requested) void handleSwitch(role);
                  else activate(role);
                }}
              />
            );
          })}
          {partnerAvailable && (
            <PartnerOption
              inPartner={inPartner}
              onClick={() => {
                setOpen(false);
                if (!inPartner) onOpenPartner?.();
              }}
            />
          )}
        </ul>
      </Dialog>
    </div>
  );
};
