import React, { useEffect, useRef, useState } from "react";
import { Check, Download, ExternalLink, Link2, Printer } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useSystemConfig } from "@/config/system-config";
import { store } from "@/shared/state/store";
import { Button, Dialog, buttonClass } from "@/shared/ui";
import { FormNotice } from "@/shared/components/forms/FormBlocks";
import { useStableHandler } from "@/shared/hooks/useStableHandler";

export interface CertificateData {
  id: string;
  studentName: string;
  courseTitle: string;
  issueDate?: string;
  scoreOrMention?: string;
  badgeTitle?: string;
  instructorName?: string;
  hoursCount?: number | string;
}

interface OfficialCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificate: CertificateData | null;
}

/** Format du certificat (A4 paysage) — dimensions fixes pour un PDF identique à l'aperçu. */
const CERT_W = 1000;
const CERT_H = 707;

const PRINT_CSS = `@media print {
  @page { size: A4 landscape; margin: 0; }
  body * { visibility: hidden !important; }
  #printable-certificate, #printable-certificate * { visibility: visible !important; }
  #printable-certificate { position: fixed; left: 0; top: 0; transform: none !important; }
}`;

/** Réduit l'aperçu à la largeur disponible sans toucher au document exporté. */
function useFitScale(width: number, active: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / width));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, active]);
  return { ref, scale };
}

/** Certificat de réussite SEN AURA ACADEMY : aperçu officiel marine & or, PDF, impression, lien de vérification. */
export const OfficialCertificateModal: React.FC<OfficialCertificateModalProps> = ({ isOpen, onClose, certificate }) => {
  const config = useSystemConfig();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const certRef = useRef<HTMLDivElement>(null);
  const { ref: fitRef, scale } = useFitScale(CERT_W, isOpen && !!certificate);
  const handleClose = useStableHandler(() => {
    setError(null);
    onClose();
  });

  const open = isOpen && !!certificate;
  const id = certificate?.id || "";
  const student = certificate?.studentName || "";
  const course = certificate?.courseTitle || "";
  const date = certificate?.issueDate || new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const verifyUrl = `https://www.senauratech.com/verify/${encodeURIComponent(id)}`;
  const director = config.leadership?.items?.find((m) => m.active !== false && /directeur g[ée]n[ée]ral/i.test(m.role));

  const handleDownloadPDF = async () => {
    if (!certRef.current || !certificate) return;
    setIsGenerating(true);
    setError(null);
    try {
      const { downloadElementAsPDF } = await import("@/services/documents/pdfGenerator");
      const fileName = `Certificat_SENAURA_${student.replace(/[^a-zA-Z0-9]/g, "_")}_${id}.pdf`;
      const success = await downloadElementAsPDF(certRef.current, fileName, {
        orientation: "landscape",
        format: "a4",
        fallbackData: {
          title: `Certificat — ${course}`,
          studentName: student,
          id,
          details: [
            certificate.badgeTitle && `Spécialisation : ${certificate.badgeTitle}`,
            certificate.scoreOrMention && `Évaluation : ${certificate.scoreOrMention}`,
            `Délivré le : ${date}`,
            certificate.instructorName && `Formateur : ${certificate.instructorName}`,
            certificate.hoursCount && `Volume horaire : ${certificate.hoursCount} heures`,
          ].filter(Boolean) as string[],
        },
        // Archivage Cloudinary réservé aux sessions connectées (/api/upload exige un jeton) :
        // sans session, l'archivage échouerait et bloquerait le téléchargement.
        archive: store.isLoggedIn ? { folder: "sen_aura_certificates", documentType: "certificate", documentId: id } : undefined,
      });
      if (!success) setError("Le PDF n'a pas pu être généré. Réessayez ou utilisez « Imprimer » puis « Enregistrer en PDF ».");
    } catch (err) {
      console.error("Erreur lors de la génération du PDF :", err);
      setError("Le PDF n'a pas pu être généré. Réessayez ou utilisez « Imprimer ».");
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
    <Dialog open={open} onClose={handleClose} size="xl" title="Certificat de réussite" description={`N° ${id}`}>
      <style>{PRINT_CSS}</style>

      <div className="mb-5 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" icon={<Download className="h-4 w-4" />} loading={isGenerating} onClick={handleDownloadPDF}>
          {isGenerating ? "Génération du PDF…" : "Télécharger le PDF"}
        </Button>
        <Button variant="outline" size="sm" icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
          Imprimer
        </Button>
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
      </div>

      {error && (
        <FormNotice tone="error" className="mb-5">
          {error}
        </FormNotice>
      )}

      {/* Aperçu réduit à la largeur ; le document lui-même garde sa taille A4 pour le PDF */}
      <div className="rounded-2xl border border-ink-100 bg-ink-50 p-2 sm:p-3">
        <div ref={fitRef} className="relative overflow-hidden" style={{ height: CERT_H * scale }}>
          <div id="printable-certificate" className="absolute left-0 top-0" style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
            <div ref={certRef} className="relative flex flex-col bg-white text-center text-navy-900" style={{ width: CERT_W, height: CERT_H }}>
              {/* Cadre marine + filet or */}
              <div className="pointer-events-none absolute inset-4 border-[6px] border-navy-900" aria-hidden="true" />
              <div className="pointer-events-none absolute inset-[30px] border border-gold-500" aria-hidden="true" />
              <img
                src="/brand/logo-mark.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 w-[420px] -translate-x-1/2 -translate-y-1/2 opacity-[0.04]"
              />

              <div className="relative flex flex-1 flex-col px-20 pb-14 pt-14">
                {/* En-tête */}
                <header className="flex items-start justify-between">
                  <img src="/brand/logo-stacked.png" alt="SEN AURA TECH" className="h-[70px] w-auto object-contain" />
                  <div className="text-right font-display text-[11px] leading-relaxed text-ink-600">
                    <p className="font-bold uppercase tracking-eyebrow text-gold-700">SEN AURA Academy</p>
                    <p>N° {id}</p>
                    <p>Délivré le {date}</p>
                  </div>
                </header>

                {/* Corps */}
                <div className="my-auto font-display">
                  <p className="text-[12px] font-bold uppercase tracking-[0.3em] text-gold-700">Certificat de réussite</p>
                  <div className="mx-auto mt-3 h-[3px] w-24 rounded-full bg-gold-500" />
                  <p className="mt-6 text-[15px] text-ink-600">Ce certificat est décerné à</p>
                  <h1 className="mt-2 text-[42px] font-extrabold leading-tight text-navy-900">{student}</h1>
                  <p className="mx-auto mt-4 max-w-[640px] text-[15px] leading-relaxed text-ink-600">
                    pour avoir suivi avec succès
                    {certificate?.hoursCount ? (
                      <>
                        {" "}
                        les <strong className="text-navy-900">{certificate.hoursCount} heures</strong> de
                      </>
                    ) : null}{" "}
                    la formation
                  </p>
                  <h2 className="mx-auto mt-2 max-w-[760px] text-[24px] font-extrabold text-navy-900">{course}</h2>
                  {(certificate?.badgeTitle || certificate?.scoreOrMention) && (
                    <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-[13px]">
                      {certificate?.badgeTitle && (
                        <span className="rounded-full bg-navy-50 px-4 py-1.5 font-semibold text-navy-900">{certificate.badgeTitle}</span>
                      )}
                      {certificate?.scoreOrMention && (
                        <span className="rounded-full bg-gold-50 px-4 py-1.5 font-semibold text-gold-800">Mention : {certificate.scoreOrMention}</span>
                      )}
                    </div>
                  )}
                </div>

                {/* Signatures & vérification */}
                <footer className="flex items-end justify-between gap-6 font-display">
                  <div className="flex items-center gap-3 text-left">
                    <div className="rounded-lg border border-ink-200 bg-white p-1.5">
                      <QRCodeCanvas value={verifyUrl} size={64} level="M" />
                    </div>
                    <div className="text-[10.5px] leading-snug text-ink-600">
                      <p className="font-bold text-navy-900">Vérification</p>
                      <p>Scannez le code pour</p>
                      <p>vérifier ce certificat</p>
                    </div>
                  </div>

                  {certificate?.instructorName && (
                    <div className="w-52">
                      <div className="h-10 border-b border-navy-900" />
                      <p className="mt-2 text-[12px] font-bold text-navy-900">{certificate.instructorName}</p>
                      <p className="text-[10.5px] text-ink-600">Formateur</p>
                    </div>
                  )}

                  {director && (
                    <div className="w-52">
                      <div className="h-10 border-b border-navy-900" />
                      <p className="mt-2 text-[12px] font-bold text-navy-900">{director.name}</p>
                      <p className="text-[10.5px] text-ink-600">{director.role}</p>
                    </div>
                  )}
                </footer>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
};
