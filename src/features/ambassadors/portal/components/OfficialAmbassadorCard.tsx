import React, { useRef, useState } from "react";
import { Camera, Check, Copy, Crop, Download, ExternalLink, FileDown, Mail, MapPin, MessageCircle, Phone, QrCode, Trash2, Upload } from "lucide-react";
import { PhotoCropper } from "@/shared/components/PhotoCropper";
import { Button, Chips, Dialog } from "@/shared/ui";
import { BRAND_CONFIG } from "@/config/constants";
import { downloadElementAsPDF, downloadElementAsPNG, getElementAsPngFile } from "@/services/documents/pdfGenerator";
import { AmbassadorQr, downloadAmbassadorQrPdf, downloadAmbassadorQrPng } from "../../components/AmbassadorQr";

export interface AmbassadorCardData {
  ambassadorCode: string;
  fullName: string;
  phone: string;
  email: string;
  region: string;
  photoUrl?: string;
  roleTitle?: string;
  issueDate?: string;
  validUntil?: string;
}

interface OfficialAmbassadorCardProps {
  data: AmbassadorCardData;
  referralLink: string;
  onUpdatePhoto?: (newPhotoUrl: string) => void;
}

type Side = "front" | "back";

/** Couleur de marque lue dans les tokens (fond des exports PNG). */
const brandNavy = () =>
  (typeof document !== "undefined" && getComputedStyle(document.documentElement).getPropertyValue("--color-navy-900").trim()) || "navy";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

/** QR code du lien de vérification + parrainage (implémentation unique du feature). */
const ReferralQr: React.FC<{ value: string }> = ({ value }) => <AmbassadorQr value={value} size={256} />;

/**
 * Carte officielle d'ambassadeur (recto / verso) aux couleurs SEN AURA TECH, exportable en PNG / PDF
 * (html-to-image, repli html2canvas) et partageable sur WhatsApp.
 */
export const OfficialAmbassadorCard: React.FC<OfficialAmbassadorCardProps> = ({ data, referralLink, onUpdatePhoto }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<HTMLCanvasElement>(null);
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
  const support = BRAND_CONFIG.contact;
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
      await downloadElementAsPDF(cardRef.current, `Carte_Ambassadeur_SEN_AURA_TECH_${code}.pdf`, { orientation: "landscape", format: "a4" });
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
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`, "_blank", "noopener,noreferrer");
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
          <Button size="sm" variant="outline" onClick={handleDownloadPNG} loading={busy === "png"} icon={<Download className="h-4 w-4" />}>
            PNG
          </Button>
          <Button size="sm" onClick={handleDownloadPDF} loading={busy === "pdf"} icon={<FileDown className="h-4 w-4" />}>
            PDF
          </Button>
        </div>
      </div>

      <p role="status" aria-live="polite" className="min-h-[1.25rem] text-[13px] font-medium text-navy-700">
        {status}
      </p>

      {/* Carte (zone exportée) */}
      <div className="@container mx-auto w-full max-w-[640px]">
        <div
          ref={cardRef}
          className="relative flex aspect-[1.6/1] w-full flex-col overflow-hidden rounded-[18px] bg-navy-900 p-[5%] text-on-strong shadow-raised"
          aria-label={`Carte d'ambassadeur de ${data.fullName}, ${side === "front" ? "recto" : "verso"}`}
          role="group"
        >
          {/* Décor : filet or en diagonale + halo marine */}
          <span aria-hidden="true" className="absolute -right-[6%] -top-[30%] h-[80%] w-[4%] rotate-[35deg] bg-gold-500" />
          <span aria-hidden="true" className="absolute -right-[2%] -top-[30%] h-[80%] w-[1.2%] rotate-[35deg] bg-gold-500/50" />
          <span aria-hidden="true" className="absolute -bottom-[45%] -left-[15%] h-[90%] w-[55%] rounded-full bg-navy-800" />

          {/* En-tête commun */}
          <div className="relative flex items-center justify-between gap-3 border-b border-gold-500/40 pb-[3%]">
            <div className="flex min-w-0 items-center gap-2 @lg:gap-3">
              <img src="/brand/logo-mark-light.png" alt="" className="h-7 w-auto shrink-0 @lg:h-10" />
              <div className="min-w-0">
                <p className="truncate font-brand text-[12px] font-extrabold leading-none tracking-[0.04em] @lg:text-[17px]">
                  SEN <span className="text-gold-500">AURA</span> TECH
                </p>
                <p className="mt-1 truncate text-[7px] font-semibold uppercase tracking-[0.06em] text-gold-400 @lg:text-[10.5px] @lg:tracking-[0.14em]">
                  {side === "front" ? "Carte d'ambassadeur officiel" : "Accréditation ambassadeur"}
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-gold-500/60 px-2 py-0.5 text-[8px] font-bold tracking-[0.04em] text-gold-400 @lg:px-3 @lg:py-1 @lg:text-[11px]">
              N° {code}
            </span>
          </div>

          {side === "front" ? (
            <>
              <div className="relative flex flex-1 items-center gap-[4%] py-[3%]">
                {photoUrl ? (
                  <img src={photoUrl} alt="" className="aspect-square w-[22%] shrink-0 rounded-2xl object-cover ring-2 ring-gold-500" />
                ) : (
                  <span className="flex aspect-square w-[22%] shrink-0 items-center justify-center rounded-2xl bg-navy-700 font-display text-[22px] font-extrabold text-gold-500 ring-2 ring-gold-500 @lg:text-[38px]">
                    {initialsOf(data.fullName)}
                  </span>
                )}
                <div className="min-w-0 flex-1 space-y-[2%]">
                  <p className="text-[7.5px] font-semibold uppercase tracking-[0.12em] text-on-strong/60 @lg:text-[10px]">Titulaire</p>
                  <p className="truncate font-display text-[14px] font-extrabold leading-tight @lg:text-[22px]">{data.fullName}</p>
                  <p className="truncate text-[9px] font-semibold text-gold-400 @lg:text-[13px]">{data.roleTitle || "Apporteur d'affaires officiel"}</p>
                  <div className="space-y-0.5 pt-[2%] text-[8.5px] text-on-strong/85 @lg:space-y-1 @lg:text-[12px]">
                    {data.phone && (
                      <p className="flex items-center gap-1.5 truncate">
                        <Phone className="h-[1.1em] w-[1.1em] shrink-0 text-gold-500" aria-hidden="true" />
                        {data.phone}
                      </p>
                    )}
                    <p className="flex items-center gap-1.5 truncate">
                      <MapPin className="h-[1.1em] w-[1.1em] shrink-0 text-gold-500" aria-hidden="true" />
                      {data.region || "Sénégal"}
                    </p>
                  </div>
                </div>
                <div className="flex w-[24%] shrink-0 flex-col items-center">
                  <button type="button" onClick={() => setQrOpen(true)} aria-label="Agrandir le QR code" className="w-full rounded-xl bg-white p-[6%] transition-transform hover:scale-[1.03]">
                    <ReferralQr value={referralLink} />
                  </button>
                  <span className="mt-1 text-[7px] font-bold uppercase tracking-[0.12em] text-gold-400 @lg:mt-1.5 @lg:text-[10px]">Scannez-moi</span>
                </div>
              </div>
              <div className="relative flex items-center justify-between gap-2 border-t border-on-strong/15 pt-[2.5%] text-[7.5px] text-on-strong/70 @lg:text-[11px]">
                <span className="truncate">Programme Ambassadeurs SEN AURA TECH</span>
                <span className="shrink-0 font-bold text-gold-400">Valable {data.validUntil || `${new Date().getFullYear()}`}</span>
              </div>
            </>
          ) : (
            <>
              <div className="relative flex flex-1 items-center gap-[5%] py-[3%]">
                <div className="min-w-0 flex-1 space-y-[3%] text-[8.5px] leading-relaxed text-on-strong/85 @lg:text-[12.5px]">
                  <p>
                    Cette carte accrédite <strong className="text-on-strong">{data.fullName}</strong> pour présenter les solutions SEN AURA TECH : applications et ERP,
                    vidéosurveillance, énergie solaire, réseaux et formations.
                  </p>
                  <p className="text-on-strong/65">Tout projet signé via ce matricule ou ce QR code est attribué à son titulaire selon les conditions du programme.</p>
                </div>
                <div className="flex w-[24%] shrink-0 flex-col items-center">
                  <div className="w-full rounded-xl bg-white p-[6%]">
                    <ReferralQr value={referralLink} />
                  </div>
                  <span className="mt-1 text-[7px] font-bold uppercase tracking-[0.12em] text-gold-400 @lg:mt-1.5 @lg:text-[10px]">Lien personnel</span>
                </div>
              </div>
              <div className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-t border-on-strong/15 pt-[2.5%] text-[7.5px] text-on-strong/70 @lg:text-[11px]">
                <span className="flex items-center gap-1">
                  <Phone className="h-[1.1em] w-[1.1em] text-gold-500" aria-hidden="true" />
                  {support.phone}
                </span>
                <span className="flex items-center gap-1">
                  <Mail className="h-[1.1em] w-[1.1em] text-gold-500" aria-hidden="true" />
                  {support.email}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Partage */}
      <div className="grid gap-2 sm:grid-cols-3">
        <Button variant="outline" onClick={handleCopyLink} icon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}>
          {copied ? "Lien copié" : "Copier mon lien"}
        </Button>
        <Button variant="secondary" onClick={handleShareWhatsApp} loading={busy === "share"} icon={<MessageCircle className="h-4 w-4" />}>
          WhatsApp
        </Button>
        <Button variant="ghost" onClick={() => setQrOpen(true)} icon={<QrCode className="h-4 w-4" />}>
          Agrandir le QR code
        </Button>
      </div>

      {/* QR code agrandi */}
      <Dialog
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        size="sm"
        title="Mon QR code"
        description="Faites scanner ce code : il ouvre la page de vérification de votre carte et vous attribue les demandes de devis du visiteur."
        footer={
          <>
            <Button variant="ghost" onClick={handleCopyLink} icon={<Copy className="h-4 w-4" />}>
              Copier le lien
            </Button>
            <a href={referralLink} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-navy-900 px-6 text-[14.5px] font-semibold text-on-strong hover:bg-navy-800">
              <ExternalLink className="h-4 w-4" /> Tester le lien
            </a>
          </>
        }
      >
        <div className="mx-auto w-56 rounded-2xl border-4 border-gold-500 bg-white p-3">
          <AmbassadorQr ref={qrRef} value={referralLink} title={`QR code de ${data.fullName} (${code})`} />
        </div>
        <p className="mt-2 text-center text-[13px] font-semibold text-navy-900">Matricule {code}</p>
        <p className="mt-1 break-all text-center text-[12.5px] text-ink-600">{referralLink}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={<Download className="h-4 w-4" />}
            onClick={() => announce(downloadAmbassadorQrPng({ canvas: qrRef.current, matricule: code, fullName: data.fullName, link: referralLink }) ? "QR code téléchargé (PNG)." : "Le téléchargement du QR code a échoué.")}
          >
            QR en PNG
          </Button>
          <Button
            size="sm"
            variant="outline"
            icon={<FileDown className="h-4 w-4" />}
            onClick={async () => announce((await downloadAmbassadorQrPdf({ canvas: qrRef.current, matricule: code, fullName: data.fullName, link: referralLink })) ? "QR code téléchargé (PDF)." : "Le téléchargement du QR code a échoué.")}
          >
            QR en PDF
          </Button>
        </div>
        <p role="status" aria-live="polite" className="mt-2 min-h-[1.25rem] text-center text-[12.5px] font-medium text-navy-700">
          {status}
        </p>
      </Dialog>

      {/* Photo */}
      <Dialog
        open={photoOpen}
        onClose={() => {
          setPhotoOpen(false);
          setCropSrc(null);
        }}
        size="sm"
        title={cropSrc ? "Cadrer la photo" : "Photo de la carte"}
        description={cropSrc ? "Déplacez et agrandissez la photo pour obtenir le meilleur cadrage." : "Une photo de face, nette et sur fond clair. JPG, PNG ou WebP, 5 Mo maximum."}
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
            <Button fullWidth variant="outline" onClick={() => setCropSrc(photoUrl)} icon={<Crop className="h-4 w-4" />}>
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
          L'image <strong className="text-navy-900">{pngName}</strong> vient d'être enregistrée dans vos téléchargements et WhatsApp s'est ouvert avec votre message.
          Ajoutez l'image avec le bouton « pièce jointe » avant d'envoyer.
        </p>
      </Dialog>
    </div>
  );
};
