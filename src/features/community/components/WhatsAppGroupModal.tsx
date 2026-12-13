import React, { useState } from "react";
import { Briefcase, Check, Copy, ExternalLink, GraduationCap, Share2, Users2 } from "lucide-react";
import { WhatsAppIcon } from "@/shared/components/SocialCommunityPills";
import { useSystemConfig } from "@/config/system-config";
import { Button, Dialog, buttonClass } from "@/shared/ui";
import { useStableHandler } from "@/shared/hooks/useStableHandler";

interface WhatsAppGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PERKS = [
  { icon: Briefcase, text: "Appels d'offres et missions tech" },
  { icon: GraduationCap, text: "Annonces Academy et offres matériel" },
  { icon: Users2, text: "Réseau d'experts, veille et partenariats" },
];

/** Invitation à la communauté WhatsApp : QR code, lien, copie et partage. */
export const WhatsAppGroupModal: React.FC<WhatsAppGroupModalProps> = ({ isOpen, onClose }) => {
  const config = useSystemConfig();
  const [copied, setCopied] = useState(false);
  const handleClose = useStableHandler(onClose);

  const groupLink = config.socials.whatsappGroup || config.homeShowcase.community.whatsappGroupLink || "";

  const customQrImage = config.socials.whatsappQrCodeImage || config.homeShowcase.community.whatsappQrCodeImage || "";
  const qrSrc = groupLink
    ? customQrImage ||
      `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(groupLink)}&color=8-40-80&bgcolor=255-255-255&margin=0`
    : customQrImage;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(groupLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: "Communauté WhatsApp — SEN AURA TECH",
          text: "Rejoignez la communauté SEN AURA TECH sur WhatsApp : opportunités tech, formations et missions au Sénégal.",
          url: groupLink,
        })
        .catch(() => null);
    } else {
      void handleCopyLink();
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      size="lg"
      title={
        <span className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-whatsapp text-on-strong">
            <WhatsAppIcon className="h-5 w-5" />
          </span>
          Communauté WhatsApp
        </span>
      }
      description="Le groupe officiel de l'écosystème SEN AURA TECH."
    >
      {!groupLink ? (
        <p className="rounded-xl bg-ink-50 p-4 text-[14px] text-ink-600">
          Le lien du groupe WhatsApp n’est pas encore configuré.
        </p>
      ) : (
        <div className="grid items-center gap-6 sm:grid-cols-[220px_1fr]">
          <figure className="mx-auto flex w-full max-w-[220px] flex-col items-center rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
            <img
              src={qrSrc}
              alt="Code QR du groupe WhatsApp SEN AURA TECH"
              width={176}
              height={176}
              className="h-44 w-44 object-contain"
            />
            <figcaption className="mt-3 text-center text-[12.5px] text-ink-600">
              Scannez avec l'appareil photo de votre téléphone
            </figcaption>
          </figure>

          <div className="space-y-5">
            <ul className="space-y-3">
              {PERKS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-[14px] text-navy-900">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>

            <div className="space-y-2">
              <a
                href={groupLink}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass("primary", "lg", "w-full")}
              >
                <WhatsAppIcon className="h-5 w-5" />
                Rejoindre le groupe
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">(nouvel onglet)</span>
              </a>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleCopyLink()}
                  icon={copied ? <Check className="h-4 w-4 text-success-500" /> : <Copy className="h-4 w-4" />}
                >
                  <span aria-live="polite">{copied ? "Lien copié" : "Copier le lien"}</span>
                </Button>
                <Button variant="outline" size="sm" onClick={handleShare} icon={<Share2 className="h-4 w-4" />}>
                  Partager
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
};
