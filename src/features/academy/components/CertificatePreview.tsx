import React from "react";
import { BadgeCheck } from "lucide-react";
import { SatLogo } from "@/shared/layouts/public/SatLogo";
import { useSystemConfig } from "@/config/system-config";
import { formatDate } from "@/shared/utils/format";
import type { VerifiedCertificateDTO } from "@/services/api/endpoints/certificates";

/**
 * Rendu « papier » d'un certificat SEN AURA ACADEMY (résultat de vérification, aperçu formateur…).
 * Couleurs fixes (hex) : un certificat reste blanc, marine et or, même en mode sombre.
 */
export const CertificatePreview = React.forwardRef<HTMLElement, { certificate: VerifiedCertificateDTO; className?: string }>(({ certificate: c, className = "" }, ref) => {
  const issued = formatDate(c.issueDate, { month: "long" }) || "—";
  const customLogo = useSystemConfig().branding?.logoUrl?.trim();
  return (
    <figure
      ref={ref}
      aria-label={`Certificat ${c.certificateNumber} délivré à ${c.studentName}`}
      className={`relative overflow-hidden rounded-2xl bg-[#ffffff] p-2 text-[#082850] shadow-raised ${className}`}
    >
      {/* Double cadre marine + filet or */}
      <div className="relative rounded-xl border-[3px] border-[#082850] p-1">
        <div className="relative rounded-lg border border-[#F4B917] px-5 py-6 text-center sm:px-10 sm:py-8">
          {/* Coins décoratifs */}
          {["left-2 top-2 border-l-2 border-t-2", "right-2 top-2 border-r-2 border-t-2", "bottom-2 left-2 border-b-2 border-l-2", "bottom-2 right-2 border-b-2 border-r-2"].map((pos) => (
            <span key={pos} className={`pointer-events-none absolute h-5 w-5 border-[#F4B917] ${pos}`} aria-hidden="true" />
          ))}

          {customLogo ? (
            // eslint-disable-next-line @next/next/no-img-element -- logo configuré dans l'administration (Cloudinary)
            <img src={customLogo} alt="Logo" crossOrigin="anonymous" className="mx-auto h-10 w-auto max-w-[220px] object-contain sm:h-12" />
          ) : (
            <SatLogo tone="dark" className="mx-auto h-7 w-auto sm:h-8" />
          )}
          <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.3em] text-[#9a7a10]">Academy</p>

          <h3 className="mt-4 font-display text-[19px] font-extrabold uppercase tracking-[0.14em] sm:text-[24px]">Certificat de réussite</h3>
          <div className="mx-auto mt-2 h-0.5 w-16 bg-[#F4B917]" aria-hidden="true" />

          <p className="mt-4 text-[12.5px] text-[#4a5a72]">Ce certificat est décerné à</p>
          <p className="mt-1 font-display text-[24px] font-extrabold leading-tight sm:text-[30px]">{c.studentName}</p>
          <p className="mt-3 text-[12.5px] text-[#4a5a72]">pour avoir suivi et validé avec succès la formation</p>
          <p className="mt-1 text-balance text-[15px] font-bold text-[#9a7a10] sm:text-[17px]">{c.courseTitle}</p>
          {(c.scoreOrMention || c.hoursCount) && (
            <p className="mt-2 text-[12.5px] text-[#4a5a72]">
              {c.scoreOrMention && <>Mention : <span className="font-semibold text-[#082850]">{c.scoreOrMention}</span></>}
              {c.scoreOrMention && c.hoursCount ? " · " : ""}
              {c.hoursCount ? <>{c.hoursCount} heures de formation</> : null}
            </p>
          )}

          {/* Pied : date · sceau · formateur */}
          <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-end gap-3 text-[11.5px]">
            <div className="text-left">
              <p className="font-semibold">{issued}</p>
              <p className="mt-1 border-t border-[#c9d2de] pt-1 text-[#4a5a72]">Date d'obtention</p>
            </div>
            <div className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#F4B917] bg-[#082850] text-[#F4B917] shadow-sm sm:h-[72px] sm:w-[72px]" aria-hidden="true">
              <BadgeCheck className="h-6 w-6" />
              <span className="mt-0.5 text-[7.5px] font-extrabold uppercase tracking-[0.12em]">Authentique</span>
            </div>
            <div className="text-right">
              <p className="truncate font-semibold">{c.instructorName || c.institution || "SEN AURA ACADEMY"}</p>
              <p className="mt-1 border-t border-[#c9d2de] pt-1 text-[#4a5a72]">{c.instructorName ? "Formateur" : "Établissement"}</p>
            </div>
          </div>

          <p className="mt-5 font-mono text-[11px] tracking-wider text-[#4a5a72]">N° {c.certificateNumber}</p>
        </div>
      </div>
    </figure>
  );
});
CertificatePreview.displayName = "CertificatePreview";
