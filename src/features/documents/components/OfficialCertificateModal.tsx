/**
 * Certificat de réussite : fenêtre d'aperçu + PDF (copie exacte, A4 paysage pleine page), impression, lien de vérification.
 * Le dessin du certificat est le modèle officiel unique : @/shared/components/OfficialCertificate.
 * Ouvrable depuis n'importe quel écran : `openCertificate(données)` (hôte monté une fois dans App).
 */
import React, { useEffect, useRef, useState } from "react";
import { getSession } from "@/shared/shell";
import { Check, Download, ExternalLink, Link2, Printer } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";
import { Button, Dialog, FitToWidth, buttonClass } from "@/shared/ui";
import { FormNotice } from "@/shared/components/forms/FormBlocks";
import { useStableHandler } from "@/shared/hooks/useStableHandler";
import { CERTIFICATE_WIDTH, OfficialCertificate, certificateVerifyUrl } from "@/shared/components/OfficialCertificate";
import { reloadIfStaleChunk } from "@/shared/components/staleChunk";

export interface CertificateData {
  id: string;
  studentName: string;
  courseTitle: string;
  issueDate?: string;
  scoreOrMention?: string;
  badgeTitle?: string;
  instructorName?: string;
  instructorTitle?: string;
  hoursCount?: number | string;
  category?: string;
  /** Aperçu (certificat pas encore délivré) : filigrane « APERÇU », pas de vérification en ligne */
  preview?: boolean;
}

interface OfficialCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificate: CertificateData | null;
}

const OPEN_EVENT = "sat:open-certificate";

/** Ouvre le certificat (aperçu + PDF) depuis n'importe quel écran. */
export function openCertificate(data: CertificateData): void {
  window.dispatchEvent(new CustomEvent<CertificateData>(OPEN_EVENT, { detail: data }));
}

/** Hôte unique (monté dans App) : écoute openCertificate. */
export const CertificateHost: React.FC = () => {
  const [cert, setCert] = useState<CertificateData | null>(null);
  useEffect(() => {
    const onOpen = (e: Event) => setCert((e as CustomEvent<CertificateData>).detail);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);
  return <OfficialCertificateModal isOpen={!!cert} certificate={cert} onClose={() => setCert(null)} />;
};

const PRINT_CSS = `@media print {
  @page { size: A4 landscape; margin: 0; }
  body * { visibility: hidden !important; }
  #printable-certificate, #printable-certificate * { visibility: visible !important; }
  #printable-certificate { position: fixed; left: 0; top: 0; }
  [data-fit-outer] { height: auto !important; overflow: visible !important; }
  [data-fit-inner] { transform: none !important; }
}`;

export const OfficialCertificateModal: React.FC<OfficialCertificateModalProps> = ({ isOpen, onClose, certificate }) => {
  const config = useSystemConfig();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const certRef = useRef<HTMLDivElement>(null);
  const handleClose = useStableHandler(() => {
    setError(null);
    onClose();
  });

  const open = isOpen && !!certificate;
  const id = certificate?.id || "";
  const student = certificate?.studentName || "";
  const verifyUrl = certificateVerifyUrl(id);
  const preview = !!certificate?.preview;

  const handleDownloadPDF = async () => {
    if (preview || !certRef.current || !certificate) return;
    setIsGenerating(true);
    setError(null);
    try {
      const [{ exportElementToPdf }, { archivePdfInBackground }] = await Promise.all([
        import("@/services/documents/domToPdf"),
        import("@/services/documents/pdfGenerator"),
      ]);
      const fileName = `Certificat_SEN_AURA_TECH_${student.replace(/[^a-zA-Z0-9]/g, "_")}_${id.replace(/[^a-zA-Z0-9-]/g, "")}.pdf`;
      const blob = await exportElementToPdf(certRef.current, {
        fileName,
        title: `Certificat ${id} — ${student}`,
        subject: certificate.courseTitle,
        orientation: "landscape",
        margin: 0,
      });
      // Archivage réservé aux sessions connectées ; il ne bloque jamais le téléchargement.
      if (getSession().isLoggedIn && !preview) archivePdfInBackground(blob, "sen_aura_certificates", "certificate", id);
    } catch (err) {
      if (reloadIfStaleChunk(err)) return; // onglet d'une ancienne version : la page se recharge
      console.error("Erreur lors de la génération du PDF :", err);
      setError("Le PDF n'a pas pu être généré. Réessayez ou utilisez « Imprimer » puis « Enregistrer en PDF ».");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Copie impossible : sélectionnez le lien manuellement.");
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      size="xl"
      theme="light"
      title="Certificat de réussite"
      description={preview ? "Aperçu — certificat non encore délivré" : `N° ${id}`}
    >
      {!preview && <style>{PRINT_CSS}</style>}

      <div className="mb-5 flex flex-wrap gap-2">
        {!preview && (
          <>
            <Button
              variant="secondary"
              size="sm"
              icon={<Download className="h-4 w-4" />}
              loading={isGenerating}
              onClick={handleDownloadPDF}
            >
              {isGenerating ? "Génération du PDF…" : "Télécharger le PDF"}
            </Button>
            <Button variant="outline" size="sm" icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
              Imprimer
            </Button>
          </>
        )}
        {!preview && (
          <>
            <Button
              variant="outline"
              size="sm"
              icon={copied ? <Check className="h-4 w-4 text-success-500" /> : <Link2 className="h-4 w-4" />}
              onClick={() => void handleCopyLink()}
            >
              <span aria-live="polite">{copied ? "Lien copié" : "Copier le lien de vérification"}</span>
            </Button>
            <a href={verifyUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost", "sm")}>
              Vérifier en ligne <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </>
        )}
      </div>

      {preview && (
        <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Aperçu de démonstration uniquement : ce certificat n’est pas délivré et ne peut pas être téléchargé ou imprimé
          depuis cette fenêtre.
        </p>
      )}

      {error && (
        <FormNotice tone="error" className="mb-5">
          {error}
        </FormNotice>
      )}

      {/* Aperçu réduit à la largeur de l'écran ; le certificat garde sa taille A4 (PDF identique sur tous les appareils) */}
      {certificate && (
        <div className="rounded-2xl border border-ink-100 bg-ink-50 p-2 sm:p-3">
          <FitToWidth width={CERTIFICATE_WIDTH}>
            <OfficialCertificate
              ref={certRef}
              id="printable-certificate"
              logoUrl={config.branding?.logoUrl?.trim() || undefined}
              data={{
                number: id,
                studentName: student,
                courseTitle: certificate.courseTitle,
                issueDate: certificate.issueDate,
                hoursCount: certificate.hoursCount,
                mention: certificate.scoreOrMention,
                instructorName: certificate.instructorName,
                instructorTitle: certificate.instructorTitle,
                category: certificate.category || certificate.badgeTitle,
                preview,
              }}
            />
          </FitToWidth>
        </div>
      )}
    </Dialog>
  );
};
