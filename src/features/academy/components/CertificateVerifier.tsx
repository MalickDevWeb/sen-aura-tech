import React, { useRef, useState } from "react";
import { BadgeCheck, Download } from "lucide-react";
import { Badge, Button, Dialog, Notice, inputClass } from "@/shared/ui";
import { certificatesApi, type VerifiedCertificateDTO as VerifiedCertificate } from "@/services/api/endpoints/certificates";
import { certificateVerifySchema } from "@/services/api/contract/domains/academy.schemas";
import { useValidatedForm } from "@/shared/validation";
import { formatDate } from "@/shared/utils/format";
import { CertificatePreview } from "./CertificatePreview";

/** Certificat de démonstration (présent dans les données d'exemple) pour essayer la vérification. */
export const EXAMPLE_CERTIFICATE_NUMBER = "SAT-CERT-2026-0042";


interface CertificateVerifierProps {
  inputId?: string;
  /** Champ + bouton côte à côte même sur mobile */
  inline?: boolean;
  /** Affiche le lien « Essayer avec un exemple » */
  showExample?: boolean;
}

/** Formulaire de vérification d'un certificat (GET /api/certificates/verify/:id) + résultat en fenêtre. */
export const CertificateVerifier: React.FC<CertificateVerifierProps> = ({ inputId, inline, showExample }) => {
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ number: string; certificate?: VerifiedCertificate; error?: string } | null>(null);

  const { errors, submit: validateAndRun, clearError } = useValidatedForm(certificateVerifySchema);

  const run = (raw: string, form?: HTMLFormElement | null) => {
    void validateAndRun(
      { certificateId: raw },
      async ({ certificateId: number }) => {
        setLoading(true);
        let r: Awaited<ReturnType<typeof certificatesApi.verify>>;
        try {
          r = await certificatesApi.verify(number);
        } catch {
          // jamais de bouton bloqué sur « chargement » : une panne réseau devient un message
          r = { ok: false, status: 0, data: null, error: null };
        } finally {
          setLoading(false);
        }
        const certificate = r.ok && r.data?.valid ? r.data.certificate : undefined;
        setResult(
          certificate
            ? { number, certificate }
            : {
                number,
                error:
                  r.status === 404
                    ? "Aucun certificat ne correspond à ce numéro. Vérifiez la référence inscrite sur le document."
                    : r.status === 0
                      ? "Connexion au serveur impossible. Réessayez dans un instant."
                      : r.error || "La vérification a échoué. Réessayez dans un instant.",
              }
        );
      },
      form
    );
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    run(value, e.currentTarget);
  };

  const tryExample = () => {
    setValue(EXAMPLE_CERTIFICATE_NUMBER);
    clearError("certificateId");
    run(EXAMPLE_CERTIFICATE_NUMBER);
  };

  const certRef = useRef<HTMLElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  /** PDF = image fidèle du certificat affiché (même mise en page, logo, sceau), centrée sur une page A4. */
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
        orientation: "auto",
        margin: 10,
      });
    } catch {
      setDownloadError("Le téléchargement a échoué. Réessayez dans un instant.");
    } finally {
      setDownloading(false);
    }
  };

  const c = result?.certificate;

  return (
    <>
      <form onSubmit={submit} className={`flex gap-2 ${inline ? "flex-row" : "flex-col sm:flex-row"}`}>
        <label htmlFor={inputId} className="sr-only">
          Numéro de certificat
        </label>
        <input
          id={inputId}
          name="certificateId"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            clearError("certificateId");
          }}
          aria-invalid={!!errors.certificateId || undefined}
          aria-describedby={errors.certificateId ? `${inputId || "cert"}-error` : undefined}
          maxLength={40}
          placeholder="Entrez le numéro…"
          autoComplete="off"
          spellCheck={false}
          className={`${inputClass} min-w-0 flex-1 uppercase placeholder:normal-case`}
        />
        <Button type="submit" variant="primary" loading={loading} disabled={!value.trim()} className="shrink-0">
          Vérifier
        </Button>
      </form>
      {errors.certificateId && (
        <p id={`${inputId || "cert"}-error`} className="mt-1.5 text-[12.5px] text-danger-500">
          {errors.certificateId}
        </p>
      )}
      {showExample && (
        <p className="mt-2 text-[13px] text-ink-600">
          Pas de certificat sous la main ?{" "}
          <button type="button" onClick={tryExample} className="font-semibold text-navy-900 underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-700">
            Essayer avec un exemple
          </button>
        </p>
      )}

      <Dialog
        open={!!result}
        onClose={() => setResult(null)}
        size={c ? "lg" : "md"}
        title={c ? "Certificat authentique" : "Certificat introuvable"}
        description={`Numéro ${result?.number ?? ""}`}
        footer={
          c ? (
            <>
              <Button variant="ghost" onClick={() => setResult(null)}>
                Fermer
              </Button>
              <Button variant="secondary" icon={<Download className="h-4 w-4" />} loading={downloading} onClick={() => downloadPdf(c)}>
                Télécharger le certificat (PDF)
              </Button>
            </>
          ) : (
            <Button variant="primary" onClick={() => setResult(null)}>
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
            <CertificatePreview ref={certRef} certificate={c} />
            {downloadError && <Notice tone="error">{downloadError}</Notice>}
          </div>
        ) : (
          <Notice tone="error">{result?.error}</Notice>
        )}
      </Dialog>
    </>
  );
};
