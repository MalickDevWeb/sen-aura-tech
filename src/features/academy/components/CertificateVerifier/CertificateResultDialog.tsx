/** Fenêtre de résultat de la vérification : certificat officiel affiché + téléchargement PDF, ou message d'erreur. */
import React, { useRef, useState } from "react";
import { BadgeCheck, Download } from "lucide-react";
import { Badge, Button, Dialog, FitToWidth, Notice } from "@/shared/ui";
import type { VerifiedCertificateDTO as VerifiedCertificate } from "@/services/api/endpoints/certificates";
import { CERTIFICATE_WIDTH, OfficialCertificate } from "@/shared/components/OfficialCertificate";
import { useSystemConfig } from "@/config/system-config";
import { reloadIfStaleChunk } from "@/shared/components/staleChunk";

export type VerificationResult = { number: string; certificate?: VerifiedCertificate; error?: string };

export const CertificateResultDialog: React.FC<{ result: VerificationResult | null; onClose: () => void }> = ({
  result,
  onClose,
}) => {
  const logoUrl = useSystemConfig().branding?.logoUrl?.trim() || undefined;
  const certRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  /** PDF = copie exacte du certificat officiel affiché (A4 paysage pleine page, identique sur tous les appareils). */
  const downloadPdf = async (c: VerifiedCertificate) => {
    const node = certRef.current;
    if (!node) return;
    setDownloading(true);
    setDownloadError("");
    try {
      const { exportElementToPdf } = await import("@/services/documents/domToPdf");
      await exportElementToPdf(node, {
        fileName: `Certificat_${c.certificateNumber}.pdf`,
        title: `Certificat ${c.certificateNumber} — ${c.studentName}`,
        subject: c.courseTitle,
        orientation: "landscape",
        margin: 0,
      });
    } catch (err) {
      if (reloadIfStaleChunk(err)) return; // onglet d'une ancienne version : la page se recharge
      setDownloadError("Le téléchargement a échoué. Réessayez dans un instant.");
    } finally {
      setDownloading(false);
    }
  };

  const c = result?.certificate;

  return (
    <Dialog
      open={!!result}
      onClose={onClose}
      size={c ? "xl" : "md"}
      theme="light"
      title={c ? "Certificat authentique" : "Certificat introuvable"}
      description={`Numéro ${result?.number ?? ""}`}
      footer={
        c ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Fermer
            </Button>
            <Button
              variant="secondary"
              icon={<Download className="h-4 w-4" />}
              loading={downloading}
              onClick={() => downloadPdf(c)}
            >
              Télécharger le certificat (PDF)
            </Button>
          </>
        ) : (
          <Button variant="primary" onClick={onClose}>
            Réessayer
          </Button>
        )
      }
    >
      {c ? (
        <div className="space-y-4">
          <Badge tone="success">
            <BadgeCheck className="h-4 w-4" /> Officiel et authentifié par SEN AURA ACADEMY
          </Badge>
          <div className="rounded-xl border border-ink-100 bg-ink-50 p-1.5">
            <FitToWidth width={CERTIFICATE_WIDTH}>
              <OfficialCertificate
                ref={certRef}
                logoUrl={logoUrl}
                data={{
                  number: c.certificateNumber,
                  studentName: c.studentName,
                  courseTitle: c.courseTitle,
                  issueDate: c.issueDate,
                  hoursCount: c.hoursCount,
                  mention: c.scoreOrMention,
                  instructorName: c.instructorName,
                  instructorTitle: c.instructorTitle,
                  category: c.category || c.badgeTitle,
                }}
              />
            </FitToWidth>
          </div>
          {downloadError && <Notice tone="error">{downloadError}</Notice>}
        </div>
      ) : (
        <Notice tone="error">{result?.error}</Notice>
      )}
    </Dialog>
  );
};
