/** Certificat officiel (rendu SVG/HTML, exportable en PDF). */
import { forwardRef } from "react";
import { useSystemConfig } from "@/config/system-config";
import { CalendarDays, Clock3, GraduationCap } from "lucide-react";
import { Backdrop, CourseTitle, GoldDefs, Laurel, Rosette, Seal } from "./ornaments";
import { InfoBand, QrIdentity, Signature, type CertificateInfo } from "./footer";
import {
  CERTIFICATE_HEIGHT,
  CERTIFICATE_WIDTH,
  ENGRAVED,
  NAVY,
  NAVY_DEEP,
  OfficialCertificateData,
  SANS,
  SCRIPT,
  SERIF,
  domainIcon,
  prettyDate,
} from "./theme";

/* ---------------- Certificat ---------------- */

export const OfficialCertificate = forwardRef<
  HTMLDivElement,
  { data: OfficialCertificateData; id?: string; logoUrl?: string }
>(({ data, id, logoUrl }, ref) => {
  const Icon = domainIcon(`${data.courseTitle} ${data.category ?? ""}`);
  // Signature : le formateur de la formation, sinon le signataire réglé par l'admin (Paramètres → Academy et certificats)
  const academy = useSystemConfig().academy;
  const signerName = data.instructorName?.trim() || academy?.certificateSignerName?.trim() || "";
  const signerTitle = data.instructorName?.trim()
    ? data.instructorTitle || "Formation SEN AURA Academy"
    : academy?.certificateSignerRole?.trim() || "SEN AURA Academy";
  const hours =
    data.hoursCount !== undefined && data.hoursCount !== "" && Number(data.hoursCount) > 0
      ? `${data.hoursCount} heures`
      : "";
  const rawMention = data.mention?.trim().replace(/^mention\s*:?\s*/i, "Mention ") ?? "";
  const mention = !rawMention
    ? "Formation validée"
    : /formation valid/i.test(rawMention)
      ? rawMention
      : `Formation validée — ${rawMention}`;
  const info = [
    { icon: CalendarDays, label: "Date d'obtention :", value: prettyDate(data.issueDate) },
    hours && { icon: Clock3, label: "Durée :", value: hours },
    { icon: GraduationCap, label: "Mention :", value: mention },
  ].filter(Boolean) as CertificateInfo[];

  return (
    <div
      ref={ref}
      id={id}
      data-theme="light"
      role="img"
      aria-label={`Certificat de réussite n° ${data.number} décerné à ${data.studentName} pour la formation ${data.courseTitle}`}
      className="relative overflow-hidden bg-white text-left"
      style={{ width: CERTIFICATE_WIDTH, height: CERTIFICATE_HEIGHT, color: NAVY, fontFamily: SANS }}
    >
      <Backdrop />

      {/* Filigrane d'aperçu */}
      {data.preview && (
        <p
          className="pointer-events-none absolute select-none"
          style={{
            left: 0,
            right: 0,
            top: 330,
            textAlign: "center",
            transform: "rotate(-14deg)",
            fontFamily: ENGRAVED,
            fontWeight: 800,
            fontSize: 120,
            color: NAVY,
            opacity: 0.06,
            letterSpacing: 12,
          }}
        >
          APERÇU
        </p>
      )}

      {/* Logo */}
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- logo configuré dans l'administration, capturé dans le PDF
        <img
          src={logoUrl}
          alt="SEN AURA TECH"
          crossOrigin="anonymous"
          className="absolute object-contain object-left"
          style={{ left: 194, top: 36, height: 74, width: 420 }}
        />
      ) : (
        <div className="absolute flex items-center" style={{ left: 194, top: 34, height: 78 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- emblème capturé dans le PDF */}
          <img
            src="/brand/logo-mark.png"
            alt=""
            aria-hidden="true"
            style={{ height: 70, width: 90, objectFit: "contain" }}
          />
          <span
            aria-hidden="true"
            style={{ margin: "0 18px 0 16px", width: 2, height: 62, background: "linear-gradient(#d9ab3b, #0b2160)" }}
          />
          <span>
            <span
              style={{
                display: "block",
                fontFamily: SANS,
                fontWeight: 800,
                fontSize: 38,
                lineHeight: 1,
                letterSpacing: 0.5,
                color: NAVY,
              }}
            >
              SEN <span style={{ color: "#e0a91f" }}>AURA</span> TECH
            </span>
            <span
              style={{
                display: "block",
                marginTop: 8,
                fontFamily: SANS,
                fontWeight: 700,
                fontSize: 12.5,
                letterSpacing: 0.6,
                color: NAVY,
              }}
            >
              TECHNOLOGIE • INNOVATION • SOLUTIONS
            </span>
          </span>
        </div>
      )}

      {/* Devise */}
      <div className="absolute text-center" style={{ left: 770, top: 30, width: 260, transform: "rotate(-5deg)" }}>
        <p
          style={{
            fontFamily: SERIF,
            fontStyle: "italic",
            fontWeight: 800,
            fontSize: 21.5,
            lineHeight: 1.15,
            color: NAVY,
          }}
        >
          Apprendre aujourd'hui,
          <br />
          Innover demain !
        </p>
        <svg viewBox="0 0 220 14" width="220" height="14" className="mx-auto mt-1" aria-hidden="true">
          <GoldDefs />
          <path
            d="M4 10 C70 2 150 2 216 6"
            fill="none"
            stroke="url(#cert-gold)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Lauriers */}
      <div className="absolute" style={{ left: 84, top: 86, width: 140, height: 170 }}>
        <Laurel className="h-full w-full" />
      </div>
      <div className="absolute" style={{ left: 899, top: 86, width: 140, height: 170 }}>
        <Laurel flip className="h-full w-full" />
      </div>

      {/* Titre */}
      <div className="absolute" style={{ left: 190, top: 124, width: 743, height: 82 }}>
        <svg viewBox="0 0 743 82" width="743" height="82" className="absolute inset-0" aria-hidden="true">
          <GoldDefs />
          <path
            d="M44 3 H699 C712 3 718 10 724 18 C730 26 740 30 740 41 C740 52 730 56 724 64 C718 72 712 79 699 79 H44 C31 79 25 72 19 64 C13 56 3 52 3 41 C3 30 13 26 19 18 C25 10 31 3 44 3 Z"
            fill="url(#cert-navy)"
            stroke="url(#cert-gold)"
            strokeWidth="4"
          />
          <path
            d="M50 11 H693 C706 11 712 22 720 30 C726 36 730 38 730 41 C730 44 726 46 720 52 C712 60 706 71 693 71 H50 C37 71 31 60 23 52 C17 46 13 44 13 41 C13 38 17 36 23 30 C31 22 37 11 50 11 Z"
            fill="none"
            stroke="#e6c25d"
            strokeWidth="1.1"
            opacity="0.75"
          />
          <circle cx="12" cy="41" r="3.2" fill="#e6c25d" />
          <circle cx="731" cy="41" r="3.2" fill="#e6c25d" />
        </svg>
        <p
          className="absolute inset-0 flex items-center justify-center"
          style={{ fontFamily: ENGRAVED, fontWeight: 800, fontSize: 48, letterSpacing: 1, color: "#ffffff" }}
        >
          CERTIFICAT DE RÉUSSITE
        </p>
      </div>

      {/* Ruban « décerné avec fierté à » */}
      <div className="absolute" style={{ left: 316, top: 196, width: 491, height: 58 }}>
        <svg viewBox="0 0 491 58" width="491" height="58" className="absolute inset-0" aria-hidden="true">
          <GoldDefs />
          <path d="M0 14 H52 V58 H0 L16 36 Z" fill="#b9871a" />
          <path d="M491 14 H439 V58 H491 L475 36 Z" fill="#b9871a" />
          <path d="M30 4 H461 V48 H30 Z" fill="url(#cert-gold-h)" />
          <path d="M30 48 L52 58 V48 Z M461 48 L439 58 V48 Z" fill="#8c6511" />
        </svg>
        <p
          className="absolute flex items-center justify-center"
          style={{
            left: 30,
            right: 30,
            top: 4,
            height: 44,
            fontFamily: ENGRAVED,
            fontWeight: 800,
            fontSize: 23,
            color: NAVY,
          }}
        >
          DÉCERNÉ AVEC FIERTÉ À
        </p>
      </div>

      {/* Nom */}
      <p
        className="absolute text-center"
        style={{
          left: 120,
          right: 120,
          top: 248,
          fontFamily: SCRIPT,
          fontSize: data.studentName.length > 26 ? 72 : 92,
          lineHeight: 1.15,
          color: NAVY,
          whiteSpace: "nowrap",
          WebkitTextStroke: `1.6px ${NAVY}`,
        }}
      >
        {data.studentName}
      </p>

      {/* Filet + étoile */}
      <svg
        viewBox="0 0 640 24"
        width="640"
        height="24"
        className="absolute"
        style={{ left: 241, top: 350 }}
        aria-hidden="true"
      >
        <GoldDefs />
        <path d="M0 13 H292" stroke="#d2a232" strokeWidth="3" />
        <path d="M348 13 H640" stroke="#d2a232" strokeWidth="3" />
        <path
          d="M320 1 L324.5 9.5 L334 10.5 L327 17 L329 26 L320 21 L311 26 L313 17 L306 10.5 L315.5 9.5 Z"
          fill="url(#cert-gold)"
        />
      </svg>

      <p
        className="absolute text-center"
        style={{ left: 0, right: 0, top: 371, fontFamily: SERIF, fontWeight: 500, fontSize: 26, color: NAVY_DEEP }}
      >
        Pour avoir suivi et validé avec succès la formation
      </p>

      {/* Formation */}
      <div
        className="absolute flex items-center justify-center"
        style={{
          left: 120,
          width: 883,
          top: 414,
          height: 56,
          borderRadius: 28,
          background: `linear-gradient(90deg, ${NAVY_DEEP}, ${NAVY} 50%, ${NAVY_DEEP})`,
          border: "3px solid #d9ab3b",
          boxShadow: "0 0 0 1.5px #f3d98a inset",
        }}
      >
        <p
          className="px-8 text-center"
          style={{
            fontFamily: SANS,
            fontWeight: 800,
            fontSize: data.courseTitle.length > 52 ? 23 : data.courseTitle.length > 40 ? 28 : 33,
            color: "#ffffff",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          <CourseTitle title={data.courseTitle} />
        </p>
      </div>

      <p
        className="absolute text-center"
        style={{
          left: 160,
          right: 160,
          top: 480,
          fontFamily: SERIF,
          fontStyle: "italic",
          fontWeight: 600,
          fontSize: 21,
          lineHeight: 1.3,
          color: NAVY,
        }}
      >
        Votre engagement, votre détermination et votre soif d'apprendre
        <br />
        sont la preuve de votre excellence.
      </p>

      {/* Bandeau d'informations */}
      <InfoBand info={info} />

      {/* QR + identité (sur la vague marine) */}
      <QrIdentity number={data.number} />

      {/* Signature */}
      {signerName && <Signature name={signerName} title={signerTitle} />}

      {/* Sceau */}
      <div className="absolute" style={{ left: 488, top: 598 }}>
        <Seal />
        {/* eslint-disable-next-line @next/next/no-img-element -- emblème capturé dans le PDF */}
        <img
          src="/brand/logo-mark.png"
          alt=""
          aria-hidden="true"
          className="absolute object-contain"
          style={{ left: 50, top: 40, width: 46, height: 38 }}
        />
      </div>

      {/* Félicitations */}
      <div className="absolute text-center" style={{ left: 656, top: 634, width: 300, transform: "rotate(-7deg)" }}>
        <p
          style={{
            fontFamily: SCRIPT,
            fontSize: 58,
            lineHeight: 1,
            color: NAVY,
            whiteSpace: "nowrap",
            WebkitTextStroke: `1.4px ${NAVY}`,
          }}
        >
          Félicitations&nbsp;!
        </p>
        <svg viewBox="0 0 240 16" width="240" height="16" className="mx-auto" aria-hidden="true">
          <GoldDefs />
          <path
            d="M6 12 C80 2 170 2 234 8"
            fill="none"
            stroke="url(#cert-gold)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Rosette du domaine */}
      <div className="absolute" style={{ left: 976, top: 604 }}>
        <Rosette icon={Icon} />
      </div>
    </div>
  );
});
OfficialCertificate.displayName = "OfficialCertificate";
