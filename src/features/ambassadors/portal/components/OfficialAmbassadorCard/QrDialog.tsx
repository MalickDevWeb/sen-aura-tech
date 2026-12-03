import React, { useRef } from "react";
import { Copy, Download, ExternalLink, FileDown } from "lucide-react";
import { Button, Dialog } from "@/shared/ui";
import { AmbassadorQr, downloadAmbassadorQrPdf, downloadAmbassadorQrPng } from "../../../components/AmbassadorQr";

interface QrDialogProps {
  open: boolean;
  onClose: () => void;
  referralLink: string;
  code: string;
  fullName: string;
  status: string;
  onCopy: () => void;
  announce: (msg: string) => void;
}

/** QR code agrandi, téléchargeable en PNG / PDF. */
export const QrDialog: React.FC<QrDialogProps> = ({
  open,
  onClose,
  referralLink,
  code,
  fullName,
  status,
  onCopy,
  announce,
}) => {
  const qrRef = useRef<HTMLCanvasElement>(null);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title="Mon QR code"
      description="Faites scanner ce code : il ouvre la page de vérification de votre carte et vous attribue les demandes de devis du visiteur."
      footer={
        <>
          <Button variant="ghost" onClick={onCopy} icon={<Copy className="h-4 w-4" />}>
            Copier le lien
          </Button>
          <a
            href={referralLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-navy-900 px-6 text-[14.5px] font-semibold text-on-strong hover:bg-navy-800"
          >
            <ExternalLink className="h-4 w-4" /> Tester le lien
          </a>
        </>
      }
    >
      <div className="mx-auto w-56 rounded-2xl border-4 border-gold-500 bg-white p-3">
        <AmbassadorQr ref={qrRef} value={referralLink} title={`QR code de ${fullName} (${code})`} />
      </div>
      <p className="mt-2 text-center text-[13px] font-semibold text-navy-900">Matricule {code}</p>
      <p className="mt-1 break-all text-center text-[12.5px] text-ink-600">{referralLink}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button
          size="sm"
          variant="outline"
          icon={<Download className="h-4 w-4" />}
          onClick={() =>
            announce(
              downloadAmbassadorQrPng({
                canvas: qrRef.current,
                matricule: code,
                fullName: fullName,
                link: referralLink,
              })
                ? "QR code téléchargé (PNG)."
                : "Le téléchargement du QR code a échoué.",
            )
          }
        >
          QR en PNG
        </Button>
        <Button
          size="sm"
          variant="outline"
          icon={<FileDown className="h-4 w-4" />}
          onClick={async () =>
            announce(
              (await downloadAmbassadorQrPdf({
                canvas: qrRef.current,
                matricule: code,
                fullName: fullName,
                link: referralLink,
              }))
                ? "QR code téléchargé (PDF)."
                : "Le téléchargement du QR code a échoué.",
            )
          }
        >
          QR en PDF
        </Button>
      </div>
      <p
        role="status"
        aria-live="polite"
        className="mt-2 min-h-[1.25rem] text-center text-[12.5px] font-medium text-navy-700"
      >
        {status}
      </p>
    </Dialog>
  );
};
