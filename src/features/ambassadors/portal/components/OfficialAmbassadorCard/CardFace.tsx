import React from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { BRAND_CONFIG } from "@/config/constants";
import { AmbassadorQr } from "../../../components/AmbassadorQr";
import { initialsOf } from "./card-utils";
import type { AmbassadorCardData, Side } from "./card-utils";

/** QR code du lien de vérification + parrainage (implémentation unique du feature). */
const ReferralQr: React.FC<{ value: string }> = ({ value }) => <AmbassadorQr value={value} size={256} />;

/** Photo (ou initiales) du recto ; cliquable pour la changer. « Changer » n'apparaît qu'au survol : absent des exports. */
const CardPhoto: React.FC<{ photoUrl?: string; initials: string; fullName: string; onEdit?: () => void }> = ({
  photoUrl,
  initials,
  fullName,
  onEdit,
}) => {
  const visuel = photoUrl ? (
    <img
      src={photoUrl}
      alt={onEdit ? "" : `Photo de ${fullName}`}
      className="h-full w-full rounded-2xl object-cover ring-2 ring-gold-500"
    />
  ) : (
    <span className="flex h-full w-full items-center justify-center rounded-2xl bg-navy-700 font-display text-[22px] font-extrabold text-gold-500 ring-2 ring-gold-500 @lg:text-[38px]">
      {initials}
    </span>
  );
  if (!onEdit) return <div className="aspect-square w-[22%] shrink-0">{visuel}</div>;
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={photoUrl ? "Changer ma photo" : "Ajouter ma photo"}
      className="group relative aspect-square w-[22%] shrink-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
    >
      {visuel}
      <span
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center rounded-2xl bg-navy-950/60 text-[9px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100 @lg:text-[12px]"
      >
        {photoUrl ? "Changer" : "Ajouter"}
      </span>
    </button>
  );
};

interface CardFaceProps {
  cardRef?: React.RefObject<HTMLDivElement | null>;
  data: AmbassadorCardData;
  side: Side;
  code: string;
  photoUrl?: string;
  referralLink: string;
  /** Clic sur le QR code : l'agrandit. Absent (carte publique en lecture seule) : QR non cliquable. */
  onOpenQr?: () => void;
  /** Clic sur la photo (ou les initiales) du recto : ouvre la fenêtre de la photo. */
  onEditPhoto?: () => void;
}

/** Recto ou verso de la carte (zone exportée en PNG / PDF). */
export const CardFace: React.FC<CardFaceProps> = ({
  cardRef,
  data,
  side,
  code,
  photoUrl,
  referralLink,
  onOpenQr,
  onEditPhoto,
}) => {
  const support = BRAND_CONFIG.contact;
  return (
    <div
      ref={cardRef}
      className="relative flex aspect-[1.6/1] w-full flex-col overflow-hidden rounded-[18px] bg-navy-900 p-[5%] text-on-strong shadow-raised"
      aria-label={`Carte d'ambassadeur de ${data.fullName}, ${side === "front" ? "recto" : "verso"}`}
      role="group"
    >
      {/* Décor : filet or en diagonale + halo marine */}
      <span aria-hidden="true" className="absolute -right-[6%] -top-[30%] h-[80%] w-[4%] rotate-[35deg] bg-gold-500" />
      <span
        aria-hidden="true"
        className="absolute -right-[2%] -top-[30%] h-[80%] w-[1.2%] rotate-[35deg] bg-gold-500/50"
      />
      <span
        aria-hidden="true"
        className="absolute -bottom-[45%] -left-[15%] h-[90%] w-[55%] rounded-full bg-navy-800"
      />

      {/* En-tête commun */}
      <div className="relative flex items-center justify-between gap-3 border-b border-gold-500/40 pb-[3%]">
        <div className="flex min-w-0 items-center gap-2 @lg:gap-3">
          <img src="/brand/logo-mark-light.png" alt="" className="h-7 w-auto shrink-0 @lg:h-10" />
          <div className="min-w-0">
            <p className="truncate font-brand text-[12px] font-extrabold leading-none tracking-[0.04em] @lg:text-[17px]">
              SEN <span className="text-gold-500">AURA</span> TECH
            </p>
            <p className="mt-1 truncate text-[7px] font-semibold uppercase tracking-[0.06em] text-gold-400 @lg:text-[10.5px] @lg:tracking-[0.14em]">
              {side === "front" ? "Carte d'ambassadeur officiel" : "Accréditation ambassadeur"}
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-gold-500/60 px-2 py-0.5 text-[8px] font-bold tracking-[0.04em] text-gold-400 @lg:px-3 @lg:py-1 @lg:text-[11px]">
          N° {code}
        </span>
      </div>

      {side === "front" ? (
        <>
          <div className="relative flex flex-1 items-center gap-[4%] py-[3%]">
            <CardPhoto
              photoUrl={photoUrl}
              initials={initialsOf(data.fullName)}
              fullName={data.fullName}
              onEdit={onEditPhoto}
            />
            <div className="min-w-0 flex-1 space-y-[2%]">
              <p className="text-[7.5px] font-semibold uppercase tracking-[0.12em] text-on-strong/60 @lg:text-[10px]">
                Titulaire
              </p>
              <p className="truncate font-display text-[14px] font-extrabold leading-tight @lg:text-[22px]">
                {data.fullName}
              </p>
              <p className="truncate text-[9px] font-semibold text-gold-400 @lg:text-[13px]">
                {data.roleTitle || "Apporteur d'affaires officiel"}
              </p>
              <div className="space-y-0.5 pt-[2%] text-[8.5px] text-on-strong/85 @lg:space-y-1 @lg:text-[12px]">
                {data.phone && (
                  <p className="flex items-center gap-1.5 truncate">
                    <Phone className="h-[1.1em] w-[1.1em] shrink-0 text-gold-500" aria-hidden="true" />
                    {data.phone}
                  </p>
                )}
                <p className="flex items-center gap-1.5 truncate">
                  <MapPin className="h-[1.1em] w-[1.1em] shrink-0 text-gold-500" aria-hidden="true" />
                  {data.region || "Sénégal"}
                </p>
              </div>
            </div>
            <div className="flex w-[24%] shrink-0 flex-col items-center">
              {onOpenQr ? (
                <button
                  type="button"
                  onClick={onOpenQr}
                  aria-label="Agrandir le QR code"
                  className="w-full rounded-xl bg-white p-[6%] transition-transform hover:scale-[1.03]"
                >
                  <ReferralQr value={referralLink} />
                </button>
              ) : (
                <div className="w-full rounded-xl bg-white p-[6%]">
                  <ReferralQr value={referralLink} />
                </div>
              )}
              <span className="mt-1 text-[7px] font-bold uppercase tracking-[0.12em] text-gold-400 @lg:mt-1.5 @lg:text-[10px]">
                Scannez-moi
              </span>
            </div>
          </div>
          <div className="relative flex items-center justify-between gap-2 border-t border-on-strong/15 pt-[2.5%] text-[7.5px] text-on-strong/70 @lg:text-[11px]">
            <span className="truncate">Programme Ambassadeurs SEN AURA TECH</span>
            <span className="shrink-0 font-bold text-gold-400">
              Valable {data.validUntil || `${new Date().getFullYear()}`}
            </span>
          </div>
        </>
      ) : (
        <>
          <div className="relative flex flex-1 items-center gap-[5%] py-[3%]">
            <div className="min-w-0 flex-1 space-y-[3%] text-[8.5px] leading-relaxed text-on-strong/85 @lg:text-[12.5px]">
              <p>
                Cette carte accrédite <strong className="text-on-strong">{data.fullName}</strong> pour présenter les
                solutions SEN AURA TECH : applications et ERP, vidéosurveillance, énergie solaire, réseaux et
                formations.
              </p>
              <p className="text-on-strong/65">
                Tout projet signé via ce matricule ou ce QR code est attribué à son titulaire selon les conditions du
                programme.
              </p>
            </div>
            <div className="flex w-[24%] shrink-0 flex-col items-center">
              <div className="w-full rounded-xl bg-white p-[6%]">
                <ReferralQr value={referralLink} />
              </div>
              <span className="mt-1 text-[7px] font-bold uppercase tracking-[0.12em] text-gold-400 @lg:mt-1.5 @lg:text-[10px]">
                Lien personnel
              </span>
            </div>
          </div>
          <div className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-t border-on-strong/15 pt-[2.5%] text-[7.5px] text-on-strong/70 @lg:text-[11px]">
            <span className="flex items-center gap-1">
              <Phone className="h-[1.1em] w-[1.1em] text-gold-500" aria-hidden="true" />
              {support.phone}
            </span>
            <span className="flex items-center gap-1">
              <Mail className="h-[1.1em] w-[1.1em] text-gold-500" aria-hidden="true" />
              {support.email}
            </span>
          </div>
        </>
      )}
    </div>
  );
};
