import React from "react";
import { User, Check, ArrowRight, Loader2, Handshake, Plus } from "lucide-react";
import type { ProfileType } from "@/services/api/contracts";
import { PROFILES_METADATA } from "@/config/profilesConfig";
import { Badge } from "@/shared/ui";
import { ICONS } from "./constants";

interface ProfileRoleOptionProps {
  role: ProfileType;
  active: boolean;
  created: boolean;
  requested: boolean;
  switching: ProfileType | null;
  statusText: string;
  onClick: () => void;
}

/** Ligne d'un profil dans la liste « Changer d'espace ». */
export const ProfileRoleOption: React.FC<ProfileRoleOptionProps> = ({
  role,
  active,
  created,
  requested,
  switching,
  statusText,
  onClick,
}) => {
  const m = PROFILES_METADATA[role];
  const Icon = ICONS[role] ?? User;
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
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
          <span className="block truncate text-[12.5px] text-ink-600">{statusText}</span>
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
};

/** Ligne « Espace Partenaire » (compte relié à une fiche partenaire). */
export const PartnerOption: React.FC<{ inPartner: boolean; onClick: () => void }> = ({ inPartner, onClick }) => (
  <li>
    <button
      type="button"
      onClick={onClick}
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
        <span className="block truncate text-[12.5px] text-ink-600">Badge, projets apportés, commissions</span>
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
);
