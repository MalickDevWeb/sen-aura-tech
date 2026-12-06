import type React from "react";
import { useRef, useState } from "react";
import { downloadElementAsPDF, downloadElementAsPNG, getElementAsPngFile } from "@/services/documents/pdfGenerator";
import { brandNavy } from "./card-utils";
import type { AmbassadorCardData, Side } from "./card-utils";
import { openExternal, whatsappShareLink } from "@/services/notifications";
import type { PhotoSaveResult } from "../../hooks/saveAmbassadorPhoto";

/** Enregistre la photo (data URL recadrée, adresse https, ou null pour la retirer). */
export type PhotoSaver = (source: string | null) => Promise<PhotoSaveResult>;

/**
 * État et actions de la carte : recto/verso, photo, exports PNG / PDF, partage et copie du lien.
 * Avec `onUpdatePhoto`, la photo est enregistrée sur le serveur (gardée après rechargement) ; sans, elle reste locale.
 */
export function useOfficialCard(data: AmbassadorCardData, referralLink: string, onUpdatePhoto?: PhotoSaver) {
  const cardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [side, setSide] = useState<Side>("front");
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(data.photoUrl);
  const [busy, setBusy] = useState<"png" | "pdf" | "share" | null>(null);
  const [status, setStatus] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  /** Image en cours de recadrage (fichier choisi ou photo actuelle) */
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [shareNoticeOpen, setShareNoticeOpen] = useState(false);
  /** Repli du partage : l'image a-t-elle vraiment été enregistrée (sinon WhatsApp s'ouvre avec le texte seul) ? */
  const [shareFileSaved, setShareFileSaved] = useState(false);

  const code = data.ambassadorCode || "AMBASSADEUR";
  const pngName = `Carte_Ambassadeur_SEN_AURA_TECH_${code}_${side === "front" ? "recto" : "verso"}.png`;

  const announce = (msg: string) => {
    setStatus(msg);
    setTimeout(() => setStatus((s) => (s === msg ? "" : s)), 4000);
  };

  /** Vrai si la photo est enregistrée (ou locale, sans `onUpdatePhoto`) ; sinon l'erreur est dans `photoError`. */
  const setPhoto = async (url?: string): Promise<boolean> => {
    setPhotoError(null);
    if (!onUpdatePhoto) {
      setPhotoUrl(url);
      return true;
    }
    setPhotoSaving(true);
    const saved = await onUpdatePhoto(url ?? null);
    setPhotoSaving(false);
    if ("error" in saved) {
      setPhotoError(saved.error);
      return false;
    }
    setPhotoUrl(saved.photoUrl ?? undefined);
    return true;
  };

  const openPhoto = () => {
    setPhotoError(null);
    setPhotoOpen(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    // Photo brute d'un téléphone récent (souvent 8 à 20 Mo) : acceptée, le recadrage la réduit à 640 px
    if (file.size > 25 * 1024 * 1024) {
      announce("Choisissez une image de moins de 25 Mo.");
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
      const ok = await downloadElementAsPDF(cardRef.current, `Carte_Ambassadeur_SEN_AURA_TECH_${code}.pdf`, {
        orientation: "landscape",
        format: "a4",
      });
      announce(
        ok
          ? "Carte téléchargée en PDF."
          : "Le PDF n'a pas pu être créé sur cet appareil. Téléchargez la carte en image (PNG) ou réessayez.",
      );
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
      openExternal(whatsappShareLink(shareMessage));
      setShareFileSaved(!!file);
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
    openPhoto,
    photoSaving,
    photoError,
    cropSrc,
    setCropSrc,
    qrOpen,
    setQrOpen,
    shareNoticeOpen,
    shareFileSaved,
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
