/** Certificat officiel (rendu SVG/HTML, exportable en PDF). */
import { forwardRef } from "react";
import { useSystemConfig } from "@/config/system-config";
import { CalendarDays, Clock3, GraduationCap } from "lucide-react";
import { Backdrop, Rosette } from "./ornaments";
import { InfoBand, QrIdentity, Signature, type CertificateInfo } from "./footer";
import { CertificateHeading, CertificateLogo } from "./header";
import { CertificateBody } from "./body";
import { CertificateClosing } from "./closing";
import {
  CERTIFICATE_HEIGHT,
  CERTIFICATE_WIDTH,
  ENGRAVED,
  NAVY,
  OfficialCertificateData,
  SANS,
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

      <CertificateLogo logoUrl={logoUrl} />

      <CertificateHeading />

      <CertificateBody data={data} />

      {/* Bandeau d'informations */}
      <InfoBand info={info} />

      {/* QR + identité (sur la vague marine) */}
      <QrIdentity number={data.number} />

      {/* Signature */}
      {signerName && <Signature name={signerName} title={signerTitle} />}

      <CertificateClosing />

      {/* Rosette du domaine */}
      <div className="absolute" style={{ left: 976, top: 604 }}>
        <Rosette icon={Icon} />
      </div>
    </div>
  );
});
OfficialCertificate.displayName = "OfficialCertificate";
