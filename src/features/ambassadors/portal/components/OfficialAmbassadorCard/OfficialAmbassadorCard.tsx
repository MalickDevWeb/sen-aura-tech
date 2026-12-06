import React from "react";
import { Camera, Check, Copy, Download, FileDown, MessageCircle, QrCode } from "lucide-react";
import { Button, Chips, Dialog } from "@/shared/ui";
import type { AmbassadorCardData, Side } from "./card-utils";
import { CardFace } from "./CardFace";
import { PhotoDialog } from "./PhotoDialog";
import { QrDialog } from "./QrDialog";
import { useOfficialCard, type PhotoSaver } from "./useOfficialCard";

interface OfficialAmbassadorCardProps {
  data: AmbassadorCardData;
  referralLink: string;
  /** Enregistre la photo sur la fiche (sinon elle n'est gardée que dans la page). */
  onUpdatePhoto?: PhotoSaver;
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
  const card = useOfficialCard(data, referralLink, onUpdatePhoto);
  const {
    cardRef,
    side,
    setSide,
    photoUrl,
    busy,
    status,
    copied,
    openPhoto,
    qrOpen,
    setQrOpen,
    shareNoticeOpen,
    shareFileSaved,
    setShareNoticeOpen,
    code,
    pngName,
    announce,
    handleDownloadPNG,
    handleDownloadPDF,
    handleShareWhatsApp,
    handleCopyLink,
  } = card;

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
          <Button size="sm" variant="soft" onClick={openPhoto} icon={<Camera className="h-4 w-4" />}>
            {photoUrl ? "Changer ma photo" : "Ajouter ma photo"}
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
          onEditPhoto={openPhoto}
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
      <PhotoDialog card={card} />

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
        {shareFileSaved ? (
          <p className="text-[14px] leading-relaxed text-ink-700">
            L'image <strong className="text-navy-900">{pngName}</strong> vient d'être enregistrée dans vos
            téléchargements et WhatsApp s'est ouvert avec votre message. Ajoutez l'image avec le bouton « pièce jointe »
            avant d'envoyer.
          </p>
        ) : (
          <p className="text-[14px] leading-relaxed text-ink-700">
            WhatsApp s'est ouvert avec votre message, mais l'image de la carte n'a pas pu être créée sur cet appareil.
            Utilisez « Image PNG », puis ajoutez l'image avec le bouton « pièce jointe ».
          </p>
        )}
      </Dialog>
    </div>
  );
};
