/**
 * Partager une page : WhatsApp, Facebook, LinkedIn, copie du lien, et menu de partage du téléphone quand il existe.
 * Les réseaux lisent l'aperçu (titre, image) dans les balises de la page partagée (src/app/router/seo.ts).
 */
import React, { useEffect, useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { whatsappShareLink } from "@/services/notifications";
import { FacebookIcon, LinkedInIcon, WhatsAppIcon } from "./SocialCommunityPills";

const enc = encodeURIComponent;

const NETWORKS = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    Icon: WhatsAppIcon,
    tone: "bg-[#25D366] text-white hover:bg-[#1ebe5b]",
    href: (url: string, text: string) => whatsappShareLink(`${text}\n${url}`),
  },
  {
    id: "facebook",
    label: "Facebook",
    Icon: FacebookIcon,
    tone: "bg-[#1877F2] text-white hover:bg-[#0f66d9]",
    href: (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    Icon: LinkedInIcon,
    tone: "bg-[#0A66C2] text-white hover:bg-[#08539e]",
    href: (url: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`,
  },
] as const;

const ROUND = "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors";

export const ShareButtons: React.FC<{
  url: string;
  /** Message joint au lien (WhatsApp, menu du téléphone) */
  text: string;
  /** Nom de ce qu'on partage, pour les lecteurs d'écran (« l'offre Stage développeur ») */
  subject: string;
  className?: string;
}> = ({ url, text, subject, className = "" }) => {
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  useEffect(() => setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt("Copiez ce lien :", url);
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`} role="group" aria-label={`Partager ${subject}`}>
      {NETWORKS.map(({ id, label, Icon, tone, href }) => (
        <a
          key={id}
          href={href(url, text)}
          target="_blank"
          rel="noopener noreferrer"
          title={`Partager sur ${label}`}
          aria-label={`Partager ${subject} sur ${label}`}
          className={`${ROUND} ${tone}`}
        >
          <Icon className="h-4 w-4" />
        </a>
      ))}
      <button
        type="button"
        onClick={() => void copy()}
        title="Copier le lien"
        aria-label={copied ? "Lien copié" : `Copier le lien de ${subject}`}
        className={`${ROUND} border border-ink-200 bg-white text-navy-900 hover:bg-ink-100`}
      >
        {copied ? <Check className="h-4 w-4 text-success-500" /> : <Link2 className="h-4 w-4" />}
      </button>
      {canNativeShare && (
        <button
          type="button"
          onClick={() => void navigator.share({ title: subject, text, url }).catch(() => undefined)}
          title="Autres applications"
          aria-label={`Partager ${subject} avec une autre application`}
          className={`${ROUND} border border-ink-200 bg-white text-navy-900 hover:bg-ink-100`}
        >
          <Share2 className="h-4 w-4" />
        </button>
      )}
      <span role="status" className="sr-only">
        {copied ? "Lien copié" : ""}
      </span>
    </div>
  );
};

/** Ligne « Partager » prête à poser dans une fiche détaillée (offre, formation, produit, pro, solution). */
export const ShareRow: React.FC<{
  url: string;
  text: string;
  subject: string;
  className?: string;
}> = ({ url, text, subject, className = "" }) => (
  <div className={`flex flex-wrap items-center gap-2 ${className}`}>
    <span className="text-[12.5px] font-semibold text-ink-600">Partager</span>
    <ShareButtons url={url} text={text} subject={subject} />
  </div>
);
