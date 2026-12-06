import React, { useState } from "react";
import { SatLogo } from "./SatLogo";
import Image from "next/image";
import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone, Send, Youtube } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";
import { FOOTER_LINKS, SOCIAL_LINKS } from "./site-nav";
import { email as emailRule, validate, z } from "@/shared/validation";
import { welcomeWhatsAppLink } from "@/services/notifications/contact";

const newsletterSchema = z.object({ email: emailRule({ required: true }) });

const TikTokIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.6 2.6 0 0 1-2.6-2.6 2.6 2.6 0 0 1 3.37-2.48V9.66A5.68 5.68 0 0 0 4.18 15.3a5.68 5.68 0 0 0 5.68 5.7 5.68 5.68 0 0 0 5.68-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.24-1.48z" />
  </svg>
);

const XIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z" />
  </svg>
);

/** Lien social affiché seulement s'il est renseigné (https) dans Paramètres → Réseaux sociaux. */
const safeUrl = (url?: string) => (url && /^https:\/\//i.test(url.trim()) ? url.trim() : "");

const LEGAL_LINKS = [
  { tab: "mentions_legales", label: "Mentions légales" },
  { tab: "confidentialite", label: "Confidentialité" },
  { tab: "conditions_generales", label: "Conditions générales" },
];

interface SiteFooterProps {
  onNavigate: (tab: string) => void;
  onOpenQuoteModal: () => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate }) => {
  const year = new Date().getFullYear();
  const { branding, contacts, socials: social } = useSystemConfig();
  const name = branding?.name || "SEN AURA TECH";
  const slogan = (branding?.slogan || "").replace(/^[^—]*—\s*/, "") || "Le digital au service des entreprises, des compétences et des opportunités au Sénégal.";
  const socials = [
    { href: safeUrl(social?.facebook) || SOCIAL_LINKS.facebook, label: "Facebook", Icon: Facebook },
    { href: safeUrl(social?.youtube) || SOCIAL_LINKS.youtube, label: "YouTube", Icon: Youtube },
    { href: safeUrl(social?.linkedin) || SOCIAL_LINKS.linkedin, label: "LinkedIn", Icon: Linkedin },
    { href: safeUrl(social?.tiktok) || SOCIAL_LINKS.tiktok, label: "TikTok", Icon: TikTokIcon },
    { href: safeUrl(social?.instagram), label: "Instagram", Icon: Instagram },
    { href: safeUrl(social?.x || social?.twitter), label: "X", Icon: XIcon },
  ].filter((s) => s.href);
  const contactEmail = contacts?.email || "";
  const contactPhone = contacts?.whatsapp || contacts?.phone || "";
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");

  // Pas encore d'API newsletter : l'inscription part par e-mail à l'équipe.
  const subscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validate(newsletterSchema, { email });
    if (!res.ok) {
      setEmailError(res.errors.email || "Adresse e-mail invalide.");
      return;
    }
    setEmailError("");
    const body = encodeURIComponent(`Bonjour, je souhaite recevoir les actualités SEN AURA TECH.\nMon e-mail : ${res.data.email}`);
    window.location.href = `${contactEmail ? `mailto:${contactEmail}` : SOCIAL_LINKS.email}?subject=${encodeURIComponent("Inscription newsletter")}&body=${body}`;
  };

  return (
    <footer className="bg-navy-900 text-on-strong">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-10 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_0.8fr_1.3fr]">
        {/* Marque */}
        <div>
          <SatLogo tone="light" className="h-10 w-auto" />
          <p className="mt-4 max-w-[300px] text-[13.5px] leading-relaxed text-on-strong/70">{slogan}</p>
          <ul className="mt-4 space-y-1.5 text-[13px] text-on-strong/75">
            {contactPhone && (
              <li>
                <a href={`tel:${contactPhone.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 hover:text-gold-400">
                  <Phone className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" /> {contactPhone}
                </a>
              </li>
            )}
            {contactEmail && (
              <li>
                <a href={`mailto:${contactEmail}`} className="inline-flex items-center gap-2 break-all hover:text-gold-400">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden="true" /> {contactEmail}
                </a>
              </li>
            )}
            {contacts?.address && (
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden="true" /> {contacts.address}
              </li>
            )}
          </ul>
        </div>

        {/* Liens */}
        <nav aria-label="Liens utiles">
          <p className="text-[14px] font-bold">Liens utiles</p>
          <ul className="mt-3 space-y-2 text-[13.5px] text-on-strong/75">
            {FOOTER_LINKS.map((l) => (
              <li key={l.tab}>
                <button type="button" onClick={() => onNavigate(l.tab)} className="hover:text-gold-400">
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Réseaux */}
        <div>
          <p className="text-[14px] font-bold">Suivez-nous</p>
          <ul className="mt-3 flex items-center gap-2.5">
            {socials.map(({ href, label, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-on-strong transition-colors hover:bg-gold-500 hover:text-navy-900"
                >
                  <Icon className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Newsletter */}
        <form onSubmit={subscribe}>
          <p className="text-[14px] font-bold">Newsletter</p>
          <p className="mt-1 text-[13px] text-on-strong/70">Recevez nos actualités et opportunités.</p>
          <div className="mt-3 flex h-11 overflow-hidden rounded-full bg-white">
            <input
              type="email"
              name="email"
              required
              maxLength={160}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError("");
              }}
              placeholder="Votre e-mail"
              aria-label="Votre e-mail"
              aria-invalid={!!emailError || undefined}
              aria-describedby={emailError ? "newsletter-error" : undefined}
              className="min-w-0 flex-1 bg-transparent px-4 text-[13.5px] text-navy-900 placeholder:text-ink-400 focus:outline-none"
            />
            <button type="submit" aria-label="S'inscrire" className="flex w-12 items-center justify-center bg-gold-500 text-navy-950 hover:bg-gold-400">
              <Send className="h-4 w-4" />
            </button>
          </div>
          {emailError && (
            <p id="newsletter-error" role="alert" className="mt-2 text-[12.5px] text-gold-300">
              {emailError}
            </p>
          )}
        </form>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-center gap-x-3 gap-y-2 px-5 py-4 sm:px-8">
          {/* Année figée au build de la page : elle peut différer de celle du navigateur (passage au 1er janvier) */}
          <p className="text-center text-[12.5px] text-on-strong/60" suppressHydrationWarning>
            © {year} {name}. Tous droits réservés.
          </p>
          <nav aria-label="Informations légales" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12.5px] text-on-strong/70">
            {LEGAL_LINKS.map((l) => (
              <button key={l.tab} type="button" onClick={() => onNavigate(l.tab)} className="hover:text-gold-400">
                {l.label}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
};

/** Bouton WhatsApp flottant (bas droite), présent sur tout le site public. */
export const WhatsAppFab: React.FC = () => {
  const href = welcomeWhatsAppLink(useSystemConfig().contacts?.whatsapp || "");
  return (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Discuter sur WhatsApp"
    className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-30 flex h-12 w-12 items-center justify-center rounded-full bg-whatsapp text-on-strong shadow-raised transition-transform hover:scale-105 lg:bottom-5 lg:right-5 lg:h-14 lg:w-14"
  >
    <svg viewBox="0 0 24 24" className="h-6 w-6 lg:h-7 lg:w-7" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.45 9.45 0 0 1-4.82-1.32l-.35-.21-3.58.94.96-3.49-.23-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.22 4.25-9.47 9.48-9.47a9.4 9.4 0 0 1 6.7 2.78 9.4 9.4 0 0 1 2.77 6.7c0 5.23-4.25 9.47-9.47 9.47zm8.06-17.53A11.33 11.33 0 0 0 12.04.63C5.76.63.65 5.74.65 12.02c0 2 .52 3.96 1.52 5.69L.55 23.6l6.04-1.58a11.36 11.36 0 0 0 5.44 1.39h.01c6.28 0 11.39-5.11 11.39-11.39 0-3.04-1.18-5.9-3.33-8.05z" />
    </svg>
  </a>
  );
};
