/** Aperçu de la fiche formateur telle que la voient les apprenants. */
import React from "react";
import { MapPin, User } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Badge, Card } from "@/shared/ui";

interface TrainerProfilePreviewProps {
  avatar: string;
  fullName: string;
  domain: string;
  region: string;
  bio: string;
  certifications: string[];
  available: boolean;
  rate: number;
  currency: "FCFA" | "EUR";
}

export const TrainerProfilePreview: React.FC<TrainerProfilePreviewProps> = ({
  avatar,
  fullName,
  domain,
  region,
  bio,
  certifications,
  available,
  rate,
  currency,
}) => (
  <aside className="min-w-0 space-y-3 xl:sticky xl:top-24">
    <p className="text-[13px] font-semibold text-ink-600">Aperçu vu par les apprenants</p>
    <Card>
      <div className="flex items-start gap-3">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt={fullName}
            className="h-14 w-14 shrink-0 rounded-2xl object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
            <User className="h-6 w-6" />
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[16px] font-bold text-navy-900">{fullName || "Votre nom"}</p>
          <p className="truncate text-[12.5px] font-semibold text-gold-700">{domain}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-ink-600">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {region}, Sénégal
          </p>
        </div>
      </div>
      {bio && <p className="mt-3 line-clamp-3 text-[13.5px] text-ink-700">{bio}</p>}
      {certifications.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {certifications.map((c) => (
            <Badge key={c} tone="gold">
              {c}
            </Badge>
          ))}
        </div>
      )}
      <div className="mt-4 flex items-center justify-between border-t border-ink-100 pt-3">
        <Badge tone={available ? "success" : "neutral"}>{available ? "Disponible" : "Complet"}</Badge>
        {rate > 0 && (
          <span className="text-[13.5px] font-bold text-navy-900">{formatCurrency(rate, currency)} / h</span>
        )}
      </div>
    </Card>
  </aside>
);
