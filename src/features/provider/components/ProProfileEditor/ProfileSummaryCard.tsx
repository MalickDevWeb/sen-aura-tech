import React from "react";
import { Camera } from "lucide-react";
import { Badge, Card, Rating, UserAvatar } from "@/shared/ui";

interface ProfileSummaryCardProps {
  fullName: string;
  avatar: string;
  category: string;
  region: string;
  certified: boolean;
  available: boolean;
  rating: number;
  reviews: number;
  uploading: boolean;
  avatarError?: string;
  /** Fiche pas encore créée côté serveur : invite à l'enregistrer. */
  showIncompleteHint: boolean;
  onUpload: (file?: File) => void;
}

/** Carte profil : photo, spécialité, certification et note (gérées par la plateforme). */
export const ProfileSummaryCard: React.FC<ProfileSummaryCardProps> = ({
  fullName,
  avatar,
  category,
  region,
  certified,
  available,
  rating,
  reviews,
  uploading,
  avatarError,
  showIncompleteHint,
  onUpload,
}) => (
  <Card className="text-center">
    <div className="relative mx-auto w-fit">
      <UserAvatar name={fullName} src={avatar || null} size={88} />
      <label className="absolute -bottom-1 -right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-gold-500 text-navy-950 shadow-card hover:bg-gold-400">
        <Camera className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">{uploading ? "Envoi de la photo…" : "Changer la photo de profil"}</span>
        <input
          type="file"
          name="avatar"
          accept="image/*"
          className="sr-only"
          disabled={uploading}
          onChange={(e) => onUpload(e.target.files?.[0])}
        />
      </label>
    </div>
    <h3 className="mt-3 text-[18px] font-extrabold text-navy-900">{fullName || "Votre nom"}</h3>
    <p className="text-[13.5px] text-ink-600">
      {category} · {region}
    </p>
    <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
      {certified ? <Badge tone="success">Certifié</Badge> : <Badge tone="warning">En attente d'agrément</Badge>}
      {available ? <Badge tone="info">Disponible</Badge> : <Badge tone="neutral">Indisponible</Badge>}
    </div>
    <div className="mt-3">
      {reviews > 0 ? (
        <Rating value={rating} count={reviews} />
      ) : (
        <span className="text-[13px] text-ink-500">Pas encore d'avis client</span>
      )}
    </div>
    {uploading && <p className="mt-2 text-[12.5px] text-ink-500">Envoi de la photo…</p>}
    {avatarError && <p className="mt-2 text-[12.5px] font-medium text-danger-500">{avatarError}</p>}
    {showIncompleteHint && (
      <p className="mt-2 text-[12.5px] text-ink-600">
        Complétez et enregistrez votre fiche pour apparaître sur la Marketplace.
      </p>
    )}
  </Card>
);
