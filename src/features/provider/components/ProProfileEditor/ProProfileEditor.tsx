/**
 * « Profil certifié & zones » de l'espace Prestataire Pro :
 * carte profil (note, certification — gérées par la plateforme), zones d'intervention, statistiques réelles,
 * formulaire de la fiche Marketplace et abonnement.
 * Chargement : GET /api/pro/profile. Enregistrement : POST /api/pro/profile (validé par proProfileSchema, revalidé
 * par le serveur) ; zones : PUT /api/pro/profile.
 */
import React from "react";
import type { ProProfileDTO } from "@/services/api/contract/domains/workspace";
import { Notice } from "@/shared/ui";
import type { Mission } from "../../hooks/useProDashboard";
import { ProfileSubscriptionCard } from "@/shared/components/workspace/ProfileSubscriptionCard";
import { ProfileSummaryCard } from "./ProfileSummaryCard";
import { ProStatsCard } from "./ProStatsCard";
import { ZonesCard } from "./ZonesCard";
import { ProProfileFormCard } from "./ProProfileFormCard";
import { useProProfileEditor } from "./useProProfileEditor";

interface ProProfileEditorProps {
  /** Missions de ce prestataire, pour les statistiques */
  completedMissions: Mission[];
  activeCount: number;
  totalEarnedFCFA: number;
  onSaved?: (profile: ProProfileDTO) => void;
}

export const ProProfileEditor: React.FC<ProProfileEditorProps> = ({
  completedMissions,
  activeCount,
  totalEarnedFCFA,
  onSaved,
}) => {
  const f = useProProfileEditor(onSaved);
  const {
    profile,
    loadingProfile,
    fullName,
    category,
    region,
    zones,
    available,
    avatar,
    uploading,
    feedback,
    errors,
    certified,
    rating,
    reviews,
    uploadAvatar,
    saveZones,
    removeZone,
  } = f;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-extrabold leading-tight text-navy-900 sm:text-[26px]">
          Profil certifié & zones
        </h2>
        <p className="mt-1 text-[14px] text-ink-600">
          Votre fiche visible par les clients sur la Marketplace des pros.
        </p>
      </div>

      {feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <ProfileSummaryCard
          fullName={fullName}
          avatar={avatar}
          category={category}
          region={region}
          certified={certified}
          available={available}
          rating={rating}
          reviews={reviews}
          uploading={uploading}
          avatarError={errors.avatar}
          showIncompleteHint={!loadingProfile && !!profile && !profile.exists}
          onUpload={uploadAvatar}
        />

        <ZonesCard zones={zones} onSave={saveZones} onRemove={removeZone} />

        <ProStatsCard
          completedMissions={completedMissions}
          activeCount={activeCount}
          totalEarnedFCFA={totalEarnedFCFA}
          rating={rating}
          reviews={reviews}
        />
      </div>

      {/* Fiche Marketplace */}
      <ProProfileFormCard f={f} />

      <ProfileSubscriptionCard profileType="PROFESSIONAL" />
    </div>
  );
};
