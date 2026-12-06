import React from "react";
import { Info } from "lucide-react";
import { Card, CardHeader } from "@/shared/ui";
import type { UserDTO } from "@/services/api/contracts";
import type { AmbassadorMeDTO } from "@/services/api/endpoints/ambassadors";
import { OfficialAmbassadorCard } from "../OfficialAmbassadorCard";
import { saveAmbassadorPhoto } from "../../hooks/saveAmbassadorPhoto";

interface AmbassadorProfileTabProps {
  ambassadorCode: string;
  ambassadorName: string;
  referralLink: string;
  currentUser: UserDTO;
  /** Fiche validée (GET /api/ambassadors/me) : prioritaire sur le compte pour ville, photo, palier. */
  account?: AmbassadorMeDTO | null;
  /** Photo enregistrée : relire la fiche, pour la retrouver en revenant sur l'onglet. */
  onPhotoSaved?: () => void;
}

/** Valeur réelle du compte, ou « Non renseigné » (jamais de coordonnées fictives). */
const real = (v?: string) => (v && v.trim() && v.trim() !== "+221" ? v.trim() : "");

export const AmbassadorProfileTab: React.FC<AmbassadorProfileTabProps> = ({
  ambassadorCode,
  ambassadorName,
  referralLink,
  currentUser,
  account,
  onPhotoSaved,
}) => {
  const phone = real(account?.phone) || real(currentUser.phone);
  const email = real(account?.email) || real(currentUser.email);
  const region = real(account?.city) || real(currentUser.region);
  const rows = [
    { label: "Matricule", value: ambassadorCode },
    { label: "Nom complet", value: ambassadorName },
    { label: "Téléphone", value: phone },
    { label: "Email", value: email },
    { label: "Ville", value: region },
    {
      label: "Palier",
      value: account?.tier
        ? `${account.tier}${account.commissionRatePercent ? ` · ${account.commissionRatePercent} %` : ""}`
        : "",
    },
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <Card className="xl:col-span-4 xl:self-start">
        <CardHeader title="Mes informations" />
        <dl className="divide-y divide-ink-100 text-[14px]">
          {rows.map((r) => (
            <div key={r.label} className="flex items-start justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-ink-600">{r.label}</dt>
              <dd
                className={`min-w-0 break-words text-right font-semibold ${r.value ? "text-navy-900" : "font-normal italic text-ink-400"}`}
              >
                {r.value || "Non renseigné"}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 flex items-start gap-2.5 rounded-xl bg-gold-50 p-3.5 text-[13px] leading-relaxed text-ink-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
          Téléchargez votre carte en PNG ou PDF pour l'imprimer ou la partager avec vos prospects.
        </p>
      </Card>

      <Card padding="lg" className="xl:col-span-8">
        <CardHeader title="Ma carte d'ambassadeur" />
        <OfficialAmbassadorCard
          data={{
            ambassadorCode,
            fullName: ambassadorName,
            phone,
            email,
            region: region || "Sénégal",
            // Photo de la fiche (serveur) : la même que sur la carte publique vérifiée.
            photoUrl: account ? account.photoUrl || undefined : currentUser.avatar,
            roleTitle: "Apporteur d'affaires officiel",
            validUntil: `${new Date().getFullYear()} – ${new Date().getFullYear() + 1}`,
          }}
          referralLink={referralLink}
          onUpdatePhoto={async (source) => {
            const saved = await saveAmbassadorPhoto(source);
            if (saved.ok) onPhotoSaved?.();
            return saved;
          }}
        />
      </Card>
    </div>
  );
};
