/**
 * Réseaux sociaux officiels SEN AURA TECH : logos des plateformes + liste des canaux
 * (liens issus de la configuration système) + barre de liens réutilisable.
 */
import React from "react";
import { useSystemConfig } from "@/config/system-config";

type IconProps = { className?: string };

/* Logos officiels des plateformes (formes vectorielles, couleur héritée). */
export const FacebookIcon: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

export const WhatsAppIcon: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.031 0C5.396 0 .029 5.367.029 11.987c0 2.115.553 4.178 1.603 5.996L0 24l6.202-1.583c1.748.953 3.714 1.455 5.829 1.455 6.627 0 12-5.367 12-11.985C24.031 5.367 18.658 0 12.031 0zm.015 21.84c-1.803 0-3.57-.484-5.111-1.398l-.367-.218-3.796.969.988-3.69-.239-.381a9.957 9.957 0 0 1-1.528-5.135c0-5.514 4.486-10 10.038-10 5.544 0 10.023 4.486 10.023 10 0 5.514-4.479 10-10.008 10zm5.498-7.514c-.301-.151-1.782-.879-2.057-.98-.276-.1-.476-.151-.676.151-.2.301-.776.98-.952 1.18-.175.201-.351.226-.652.075-.301-.151-1.272-.469-2.423-1.496-.895-.798-1.5-1.784-1.676-2.085-.175-.301-.019-.464.132-.614.136-.135.301-.351.451-.527.151-.176.201-.301.301-.502.1-.201.05-.377-.025-.527-.075-.151-.676-1.631-.926-2.233-.244-.587-.492-.507-.676-.517l-.576-.01c-.201 0-.527.075-.803.377-.276.301-1.053 1.029-1.053 2.509s1.078 2.91 1.229 3.111c.151.201 2.122 3.24 5.141 4.544.718.311 1.279.497 1.716.636.722.23 1.379.198 1.898.12.579-.087 1.782-.728 2.033-1.431.251-.703.251-1.305.176-1.431-.075-.126-.276-.201-.577-.352z" />
  </svg>
);

export const TikTokIcon: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.27 1.76-.23 1.02.04 2.14.72 2.94.7.83 1.79 1.25 2.87 1.13 1.17-.07 2.23-.84 2.64-1.92.17-.47.22-.97.22-1.47V.02z" />
  </svg>
);

export const YouTubeIcon: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

export const LinkedInIcon: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.64c-.88 0-1.6.72-1.6 1.6 0 .88.72 1.6 1.6 1.6.88 0 1.6-.72 1.6-1.6 0-.88-.72-1.6-1.6-1.6z" />
  </svg>
);

export const XTwitterIcon: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export const InstagramIcon: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  </svg>
);

export interface SocialChannel {
  id: string;
  name: string;
  /** Usage du canal (ex. « Communauté & Emplois ») */
  hint: string;
  url: string;
  icon: React.FC<IconProps>;
}

/** Canaux officiels, liens lus dans la configuration système (modifiable par l'administration). */
export function useDynamicSocialChannels(): SocialChannel[] {
  const { socials, homeShowcase } = useSystemConfig();
  const channels: SocialChannel[] = [
    {
      id: "whatsapp",
      name: "WhatsApp",
      hint: "Communauté & emplois",
      url: socials.whatsappGroup || homeShowcase.community.whatsappGroupLink,
      icon: WhatsAppIcon,
    },
    { id: "linkedin", name: "LinkedIn", hint: "Emplois & B2B", url: socials.linkedin, icon: LinkedInIcon },
    { id: "facebook", name: "Facebook", hint: "Actualités", url: socials.facebook, icon: FacebookIcon },
    { id: "youtube", name: "YouTube", hint: "Tutoriels", url: socials.youtube, icon: YouTubeIcon },
    { id: "instagram", name: "Instagram", hint: "Coulisses", url: socials.instagram, icon: InstagramIcon },
    { id: "tiktok", name: "TikTok", hint: "Vidéos courtes", url: socials.tiktok, icon: TikTokIcon },
    { id: "x", name: "X", hint: "Fil d'actualité", url: socials.x || socials.twitter, icon: XTwitterIcon },
  ];
  return channels.filter((c) => !!c.url);
}

interface SocialPillsBarProps {
  /** `iconsOnly` : pastilles rondes ; les autres valeurs (héritées) affichent des puces avec libellé. */
  variant?: "pills" | "cards" | "compact" | "grid" | "iconsOnly" | "footerRow";
  className?: string;
}

/** Liens vers les réseaux officiels. */
export const SocialPillsBar: React.FC<SocialPillsBarProps> = ({ variant = "pills", className = "" }) => {
  const channels = useDynamicSocialChannels();

  if (variant === "iconsOnly") {
    return (
      <div className={`flex flex-wrap items-center gap-2 ${className}`}>
        {channels.map(({ id, name, url, icon: Icon }) => (
          <a
            key={id}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`SEN AURA TECH sur ${name}`}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-200 bg-white text-navy-900 transition-colors hover:border-navy-900 hover:bg-navy-900 hover:text-on-strong"
          >
            <Icon className="h-4 w-4" />
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {channels.map(({ id, name, url, icon: Icon }) => (
        <a
          key={id}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-ink-200 bg-white px-3.5 text-[13px] font-semibold text-navy-900 transition-colors hover:border-navy-900 hover:bg-ink-50"
        >
          <Icon className="h-4 w-4" />
          {name}
        </a>
      ))}
    </div>
  );
};
