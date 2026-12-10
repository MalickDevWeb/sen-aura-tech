/**
 * Sélecteur d'espace (Client, Vendeur, Prestataire, Formateur…) d'un compte unique :
 * bouton compact dans la barre du tableau de bord, liste des profils dans une Dialog.
 */
import React, { useCallback, useEffect, useState } from "react";
import { getSession, on, sessionActions, setTeamSpace, useTeamSpace } from "@/shared/shell";
import { ChevronDown, User, Plus, Handshake, UsersRound } from "lucide-react";
import { setPartnerSpace, usePartnerSpace } from "@/shared/state/partner-space";
import type { ProfileType } from "@/services/api/contracts";
import { PROFILES_METADATA } from "@/config/profilesConfig";
import { isRoleAvailable, useSystemConfig } from "@/config/system-config";
import { Button, Dialog, Notice } from "@/shared/ui";
import { ICONS, SUB_LABEL } from "./constants";
import { ProfileRoleOption, SpaceOption } from "./ProfileOptions";

interface ProfileSwitcherProps {
  onOpenActivationModal?: (initialProfile?: ProfileType) => void;
  compact?: boolean;
  /** Conservé pour compatibilité (l'ancienne liste déroulante) */
  align?: "left" | "right";
  className?: string;
  /** Compte relié à une fiche partenaire : affiche l'Espace Partenaire dans la liste */
  partnerAvailable?: boolean;
  onOpenPartner?: () => void;
  /** Membre de l'équipe (délégation ACTIVE) : affiche l'« Espace Équipe » dans la liste */
  teamAvailable?: boolean;
  onOpenTeam?: () => void;
}

export const ProfileSwitcher: React.FC<ProfileSwitcherProps> = ({
  onOpenActivationModal,
  compact = false,
  className = "",
  partnerAvailable = false,
  onOpenPartner,
  teamAvailable = false,
  onOpenTeam,
}) => {
  const partnerOn = usePartnerSpace();
  const inTeam = useTeamSpace() && teamAvailable;
  const [open, setOpen] = useState(false);
  const [currentRole, setCurrentRole] = useState<ProfileType>((getSession().user.role as ProfileType) || "CLIENT");
  const [switching, setSwitching] = useState<ProfileType | null>(null);
  const [error, setError] = useState("");
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const a = on("ROLE_CHANGED", (r) => setCurrentRole(r as ProfileType));
    const b = on("PROFILE_SWITCHED", (r) => setCurrentRole(r as ProfileType));
    return () => {
      a();
      b();
    };
  }, []);

  const profiles = getSession().user.profiles || {};
  const inPartner = partnerAvailable && partnerOn && currentRole === "CLIENT" && !inTeam;
  const meta = inTeam
    ? { title: "Espace Équipe" }
    : inPartner
      ? { title: "Partenaire" }
      : PROFILES_METADATA[currentRole] || PROFILES_METADATA.CLIENT;
  const CurrentIcon = inTeam ? UsersRound : inPartner ? Handshake : (ICONS[currentRole] ?? User);

  const config = useSystemConfig();
  const baseRoles: ProfileType[] = ["CLIENT", "VENDEUR", "PROFESSIONAL", "FORMATEUR"];
  if (getSession().user.role === "ADMIN" || getSession().user.id === "admin") baseRoles.push("ADMIN");
  if (getSession().user.role === "AMBASSADOR" || profiles.AMBASSADOR) baseRoles.push("AMBASSADOR");
  const roles = baseRoles.filter((r) => isRoleAvailable(config, r));

  const activate = (role?: ProfileType) => {
    setOpen(false);
    onOpenActivationModal?.(role);
  };

  const handleSwitch = async (role: ProfileType) => {
    setPartnerSpace(false);
    setTeamSpace(false);
    if (role === currentRole) {
      setOpen(false);
      return;
    }
    setSwitching(role);
    setError("");
    const ok = await sessionActions.switchProfile(role).catch(() => false);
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
                {inTeam ? "Droits délégués" : inPartner ? "Partenaire officiel" : statusText(currentRole)}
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
        description={`Un seul compte pour tous vos profils : ${getSession().user.fullName || ""}`}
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
            const active = currentRole === role && !inPartner && !inTeam;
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
            <SpaceOption
              active={inPartner}
              icon={Handshake}
              title="Partenaire"
              text="Badge, projets apportés, commissions"
              onClick={() => {
                setOpen(false);
                if (!inPartner) onOpenPartner?.();
              }}
            />
          )}
          {teamAvailable && (
            <SpaceOption
              active={inTeam}
              icon={UsersRound}
              title="Espace Équipe"
              text="Ce que vos rôles d'équipe vous permettent de gérer"
              onClick={() => {
                setOpen(false);
                if (!inTeam) onOpenTeam?.();
              }}
            />
          )}
        </ul>
      </Dialog>
    </div>
  );
};
