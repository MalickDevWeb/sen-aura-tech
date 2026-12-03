import type React from "react";
import { useRef, useState } from "react";
import { downloadElementAsPDF, downloadElementAsPNG, getElementAsPngFile } from "@/services/documents/pdfGenerator";
import { brandNavy } from "./card-utils";
import type { AmbassadorCardData, Side } from "./card-utils";

/** État et actions de la carte : recto/verso, photo, exports PNG / PDF, partage et copie du lien. */
export function useOfficialCard(
  data: AmbassadorCardData,
  referralLink: string,
  onUpdatePhoto?: (newPhotoUrl: string) => void,
) {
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

  return {
    cardRef,
    fileInputRef,
    side,
    setSide,
    photoUrl,
    busy,
    status,
    copied,
    photoOpen,
    setPhotoOpen,
    cropSrc,
    setCropSrc,
    qrOpen,
    setQrOpen,
    shareNoticeOpen,
    setShareNoticeOpen,
    code,
    pngName,
    announce,
    setPhoto,
    handleFileUpload,
    handleDownloadPNG,
    handleDownloadPDF,
    handleShareWhatsApp,
    handleCopyLink,
  };
}

export type OfficialCardState = ReturnType<typeof useOfficialCard>;
