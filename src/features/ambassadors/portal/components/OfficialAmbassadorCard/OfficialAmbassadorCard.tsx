import React, { useRef, useState } from "react";
import { Camera, Check, Copy, Crop, Download, FileDown, MessageCircle, QrCode, Trash2, Upload } from "lucide-react";
import { PhotoCropper } from "@/shared/components/PhotoCropper";
import { Button, Chips, Dialog } from "@/shared/ui";
import { downloadElementAsPDF, downloadElementAsPNG, getElementAsPngFile } from "@/services/documents/pdfGenerator";
import { brandNavy } from "./card-utils";
import type { AmbassadorCardData, Side } from "./card-utils";
import { CardFace } from "./CardFace";
import { QrDialog } from "./QrDialog";

interface OfficialAmbassadorCardProps {
  data: AmbassadorCardData;
  referralLink: string;
  onUpdatePhoto?: (newPhotoUrl: string) => void;
}

/**
 * Carte officielle d'ambassadeur (recto / verso) aux couleurs SEN AURA TECH, exportable en PNG / PDF
 * (html-to-image, repli html2canvas) et partageable sur WhatsApp.
 */
export const OfficialAmbassadorCard: React.FC<OfficialAmbassadorCardProps> = ({
  data,
  referralLink,
  onUpdatePhoto,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [side, setSide] = useState<Side>("front");
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(data.photoUrl);
  const [busy, setBusy] = useState<"png" | "pdf" | "share" | null>(null);
  const [status, setStatus] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  /** Image en cours de recadrage (fichier choisi ou photo actuelle) */
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [shareNoticeOpen, setShareNoticeOpen] = useState(false);

  const code = data.ambassadorCode || "AMBASSADEUR";
  const pngName = `Carte_Ambassadeur_SEN_AURA_TECH_${code}_${side === "front" ? "recto" : "verso"}.png`;

  const announce = (msg: string) => {
    setStatus(msg);
    setTimeout(() => setStatus((s) => (s === msg ? "" : s)), 4000);
  };

  const setPhoto = (url?: string) => {
    setPhotoUrl(url);
    if (url && onUpdatePhoto) onUpdatePhoto(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      announce("Choisissez une image de moins de 5 Mo.");
      return;
    }
    const reader = new FileReader();
    // Étape suivante : cadrage (déplacer, agrandir) avant d'enregistrer
    reader.onloadend = () => setCropSrc(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleDownloadPNG = async () => {
    if (!cardRef.current) return;
    setBusy("png");
    const ok = await downloadElementAsPNG(cardRef.current, pngName, { backgroundColor: brandNavy(), pixelRatio: 3 });
    announce(ok ? "Carte téléchargée en PNG haute définition." : "Le téléchargement de l'image a échoué. Réessayez.");
    setBusy(null);
  };

  const handleDownloadPDF = async () => {
    if (!cardRef.current) return;
    setBusy("pdf");
    try {
      await downloadElementAsPDF(cardRef.current, `Carte_Ambassadeur_SEN_AURA_TECH_${code}.pdf`, {
        orientation: "landscape",
        format: "a4",
      });
      announce("Carte téléchargée en PDF.");
    } catch {
      announce("La génération du PDF a échoué. Réessayez.");
    } finally {
      setBusy(null);
    }
  };

  const shareMessage =
    `Carte officielle d'ambassadeur SEN AURA TECH\n\n` +
    `Nom : ${data.fullName}\nMatricule : ${code}\n` +
    (data.region ? `Région : ${data.region}\n` : "") +
    `\nDécouvrez nos solutions : ${referralLink}` +
    (data.phone ? `\nContact direct : ${data.phone}` : "");

  const handleShareWhatsApp = async () => {
    if (!cardRef.current) return;
    setBusy("share");
    try {
      const file = await getElementAsPngFile(cardRef.current, pngName, { backgroundColor: brandNavy(), pixelRatio: 3 });
      if (file && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ title: `Carte d'ambassadeur — ${data.fullName}`, text: shareMessage, files: [file] });
          return;
        } catch {
          /* partage annulé ou refusé : on passe au repli WhatsApp Web */
        }
      }
      if (file) {
        const url = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(url);
      }
      window.open(
        `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`,
        "_blank",
        "noopener,noreferrer",
      );
      setShareNoticeOpen(true);
    } finally {
      setBusy(null);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      announce("Lien de parrainage copié.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copiez ce lien :", referralLink);
    }
  };

  return (
    <div className="space-y-5">
      {/* Barre d'actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Chips<Side>
          items={[
            { id: "front", label: "Recto" },
            { id: "back", label: "Verso" },
          ]}
          value={side}
          onChange={setSide}
          className="pb-0"
        />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" onClick={() => setPhotoOpen(true)} icon={<Camera className="h-4 w-4" />}>
            Photo
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleDownloadPNG}
            loading={busy === "png"}
            icon={<Download className="h-4 w-4" />}
          >
            PNG
          </Button>
          <Button
            size="sm"
            onClick={handleDownloadPDF}
            loading={busy === "pdf"}
            icon={<FileDown className="h-4 w-4" />}
          >
            PDF
          </Button>
        </div>
      </div>

      <p role="status" aria-live="polite" className="min-h-[1.25rem] text-[13px] font-medium text-navy-700">
        {status}
      </p>

      {/* Carte (zone exportée) */}
      <div className="@container mx-auto w-full max-w-[640px]">
        <CardFace
          cardRef={cardRef}
          data={data}
          side={side}
          code={code}
          photoUrl={photoUrl}
          referralLink={referralLink}
          onOpenQr={() => setQrOpen(true)}
        />
      </div>

      {/* Partage */}
      <div className="grid gap-2 sm:grid-cols-3">
        <Button
          variant="outline"
          onClick={handleCopyLink}
          icon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        >
          {copied ? "Lien copié" : "Copier mon lien"}
        </Button>
        <Button
          variant="secondary"
          onClick={handleShareWhatsApp}
          loading={busy === "share"}
          icon={<MessageCircle className="h-4 w-4" />}
        >
          WhatsApp
        </Button>
        <Button variant="ghost" onClick={() => setQrOpen(true)} icon={<QrCode className="h-4 w-4" />}>
          Agrandir le QR code
        </Button>
      </div>

      {/* QR code agrandi */}
      <QrDialog
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        referralLink={referralLink}
        code={code}
        fullName={data.fullName}
        status={status}
        onCopy={handleCopyLink}
        announce={announce}
      />

      {/* Photo */}
      <Dialog
        open={photoOpen}
        onClose={() => {
          setPhotoOpen(false);
          setCropSrc(null);
        }}
        size="sm"
        title={cropSrc ? "Cadrer la photo" : "Photo de la carte"}
        description={
          cropSrc
            ? "Déplacez et agrandissez la photo pour obtenir le meilleur cadrage."
            : "Une photo de face, nette et sur fond clair. JPG, PNG ou WebP, 5 Mo maximum."
        }
      >
        <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
        {cropSrc ? (
          <PhotoCropper
            src={cropSrc}
            onCancel={() => setCropSrc(null)}
            onConfirm={(url) => {
              setPhoto(url);
              setCropSrc(null);
              setPhotoOpen(false);
              announce("Photo mise à jour.");
            }}
          />
        ) : (
          <div className="space-y-2">
            <Button fullWidth onClick={() => fileInputRef.current?.click()} icon={<Upload className="h-4 w-4" />}>
              {photoUrl ? "Importer une autre photo" : "Importer une photo"}
            </Button>
            {photoUrl && (
              <Button
                fullWidth
                variant="outline"
                onClick={() => setCropSrc(photoUrl)}
                icon={<Crop className="h-4 w-4" />}
              >
                Recadrer la photo
              </Button>
            )}
            {photoUrl && (
              <Button
                fullWidth
                variant="ghost"
                onClick={() => {
                  setPhoto(undefined);
                  setPhotoOpen(false);
                  announce("Photo retirée : vos initiales s'affichent sur la carte.");
                }}
                icon={<Trash2 className="h-4 w-4" />}
              >
                Retirer la photo
              </Button>
            )}
          </div>
        )}
      </Dialog>

      {/* Repli du partage WhatsApp (pas de partage de fichier natif) */}
      <Dialog
        open={shareNoticeOpen}
        onClose={() => setShareNoticeOpen(false)}
        size="sm"
        title="Joignez votre carte dans WhatsApp"
        footer={
          <Button onClick={() => setShareNoticeOpen(false)} data-autofocus>
            Compris
          </Button>
        }
      >
        <p className="text-[14px] leading-relaxed text-ink-700">
          L'image <strong className="text-navy-900">{pngName}</strong> vient d'être enregistrée dans vos téléchargements
          et WhatsApp s'est ouvert avec votre message. Ajoutez l'image avec le bouton « pièce jointe » avant d'envoyer.
        </p>
      </Dialog>
    </div>
  );
};
