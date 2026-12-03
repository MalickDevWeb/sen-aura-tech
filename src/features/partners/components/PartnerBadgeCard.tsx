/**
 * Badge officiel d'un partenaire : carte aux couleurs SEN AURA TECH + QR code qui ouvre sa vérification publique
 * (/ecosysteme?partenaire=<ID>). Téléchargeable en PNG / PDF (A6), lien copiable.
 * Une seule implémentation pour l'espace partenaire et l'administration (QR et badge : @/shared/components/OfficialQr).
 */
import React, { useRef, useState } from "react";
import { BadgeCheck, Check, Copy, Download, FileDown, MapPin, ShieldX } from "lucide-react";
import { Button } from "@/shared/ui";
import {
  OfficialQr,
  downloadOfficialBadgePdf,
  downloadOfficialBadgePng,
  type OfficialBadgeInput,
} from "@/shared/components/OfficialQr";
import { partnerVerifyPath, type PartnerDTO } from "@/services/api/contract/domains/quotes";

const siteOrigin = () => (typeof window !== "undefined" ? window.location.origin : "https://www.senauratech.com");

/** Lien public complet du QR code. */
export const partnerVerifyUrl = (partnerId: string) => `${siteOrigin()}${partnerVerifyPath(partnerId)}`;

interface PartnerBadgeCardProps {
  partner: Pick<PartnerDTO, "id" | "companyName" | "contactName" | "city" | "sector" | "partnershipType" | "status">;
  /** Version compacte (liste admin) : QR + boutons seulement */
  compact?: boolean;
}

export const PartnerBadgeCard: React.FC<PartnerBadgeCardProps> = ({ partner, compact }) => {
  const qrRef = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const link = partnerVerifyUrl(partner.id);
  const active = partner.status === "VALIDE";

  const badge = (): OfficialBadgeInput => ({
    canvas: qrRef.current,
    code: partner.id,
    name: partner.companyName,
    subtitle: [partner.contactName, partner.city].filter(Boolean).join(" · "),
    link,
    title: "Partenaire officiel",
    codeLabel: "Partenaire n°",
    scanHint: "Scannez pour vérifier le partenaire",
    filePrefix: "Badge_Partenaire",
  });

  const announce = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage((m) => (m === msg ? "" : m)), 3500);
  };
  const png = () =>
    announce(downloadOfficialBadgePng(badge()) ? "Badge téléchargé (PNG)." : "Le téléchargement a échoué. Réessayez.");
  const pdf = async () =>
    announce(
      (await downloadOfficialBadgePdf(badge()))
        ? "Badge téléchargé (PDF A6, prêt à imprimer)."
        : "Le téléchargement a échoué. Réessayez.",
    );
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      announce("Lien de vérification copié.");
    } catch {
      window.prompt("Copiez ce lien :", link);
    }
  };

  const actions = (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" icon={<Download className="h-4 w-4" />} onClick={png} disabled={!active}>
        PNG
      </Button>
      <Button size="sm" icon={<FileDown className="h-4 w-4" />} onClick={pdf} disabled={!active}>
        PDF
      </Button>
      <Button
        size="sm"
        variant="ghost"
        icon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        onClick={copy}
      >
        {copied ? "Copié" : "Copier le lien"}
      </Button>
    </div>
  );

  if (compact) {
    return (
      <div className="flex min-w-0 items-center gap-2">
        <div className="w-14 shrink-0 rounded-lg bg-[#ffffff] p-1 ring-1 ring-ink-100">
          <OfficialQr ref={qrRef} value={link} size={256} title={`QR code du partenaire ${partner.id}`} />
        </div>
        <div className="flex min-w-0 flex-wrap gap-1 lg:flex-nowrap">
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Badge PNG de ${partner.companyName}`}
            title="Badge PNG"
            onClick={png}
            disabled={!active}
          >
            <Download className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Badge PDF de ${partner.companyName}`}
            title="Badge PDF (A6)"
            onClick={pdf}
            disabled={!active}
          >
            <FileDown className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Copier le lien de vérification de ${partner.companyName}`}
            title="Copier le lien"
            onClick={copy}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>
        <span role="status" aria-live="polite" className="sr-only">
          {message}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Carte officielle (couleurs fixes : reste lisible en mode sombre) */}
      <div className="relative overflow-hidden rounded-[22px] bg-[#082850] p-5 text-[#ffffff] shadow-raised sm:p-6">
        <span
          aria-hidden="true"
          className="absolute -right-10 -top-16 h-48 w-48 rounded-full border-[10px] border-[#F4B917]/40"
        />
        <span aria-hidden="true" className="absolute -bottom-24 right-40 h-40 w-40 rounded-full bg-[#ffffff]/5" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#F4B917]">SEN AURA TECH</p>
            <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#F4B917] px-3 py-1 text-[12px] font-extrabold uppercase tracking-wide text-[#05172f]">
              {active ? (
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ShieldX className="h-4 w-4" aria-hidden="true" />
              )}
              {active ? "Partenaire officiel" : "Badge inactif"}
            </p>
            <p className="mt-4 font-display text-[24px] font-extrabold leading-tight text-[#ffffff] sm:text-[28px]">
              {partner.companyName}
            </p>
            <p className="mt-1 text-[14px] text-[#ffffff]/80">{partner.contactName}</p>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#ffffff]/75">
              {partner.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#F4B917]" aria-hidden="true" /> {partner.city}
                </span>
              )}
              {partner.sector && <span>{partner.sector}</span>}
              {partner.partnershipType && <span>· {partner.partnershipType}</span>}
            </p>
            <p className="mt-4 font-mono text-[15px] font-bold tracking-wider text-[#F4B917]">N° {partner.id}</p>
          </div>
          <div className="w-36 shrink-0 self-center rounded-2xl bg-[#ffffff] p-2 sm:w-40">
            <OfficialQr
              ref={qrRef}
              value={link}
              size={512}
              title={`QR code de vérification du partenaire ${partner.id}`}
            />
            <p className="mt-1 text-center text-[10.5px] font-semibold text-[#082850]">Scannez pour vérifier</p>
          </div>
        </div>
      </div>

      {actions}
      <p role="status" aria-live="polite" className="min-h-[1.25rem] text-[13px] font-medium text-navy-700">
        {message ||
          (active
            ? "Imprimez ce badge ou partagez le lien : vos clients vérifient en un scan que vous êtes partenaire officiel."
            : "Votre badge n'est pas valable tant que le partenariat n'est pas actif.")}
      </p>
    </div>
  );
};
