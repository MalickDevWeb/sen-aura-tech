/**
 * Accueil mobile — « Que voulez-vous faire ? » : la recherche du site et 6 tuiles d'action (maquette « mode
 * application »). Une tuile dont le service est fermé dans le Pilotage n'apparaît pas.
 */
import React, { useState } from "react";
import { FileText, MessageCircle, Package, Search, type LucideIcon } from "lucide-react";
import { isModuleOn, useSystemConfig } from "@/config/system-config";
import { welcomeWhatsAppLink } from "@/services/notifications/contact";
import { SECTION_ICONS } from "@/shared/layouts/public/site-nav";
import { runSiteSearch } from "@/shared/layouts/public/site-search";
import { useSession, useSiteNav } from "@/shared/shell";
import { IconTile, ICON_STROKE } from "@/shared/ui";

interface Tile {
  id: string;
  label: string;
  icon: LucideIcon;
  onClick?: () => void;
  /** Lien externe (WhatsApp) */
  href?: string;
}

const TILE_CLASS =
  "group flex h-full min-h-[96px] w-full flex-col gap-2.5 rounded-[18px] border border-ink-200 bg-white p-3.5 text-left shadow-card transition-colors active:bg-ink-50";
const LABEL_CLASS = "text-[14.5px] font-bold leading-tight text-navy-900";

interface HomeQuickActionsProps {
  quotesOpen: boolean;
  /** Devis (ou page Contact si les devis sont fermés) */
  onQuote: () => void;
}

export const HomeQuickActions: React.FC<HomeQuickActionsProps> = ({ quotesOpen, onQuote }) => {
  const config = useSystemConfig();
  const { navigate, openAuth } = useSiteNav();
  const session = useSession();
  const [query, setQuery] = useState("");
  const on = (key: Parameters<typeof isModuleOn>[1]) => isModuleOn(config, key);

  // Commandes : « Mes commandes » de l'espace ; sans session, connexion (une commande passée sans compte y est
  // rattachée à la création du compte avec le même numéro)
  const trackOrder = () => (session.isLoggedIn ? navigate("dashboard") : openAuth({ toDashboard: true }));

  const all: (Tile | false)[] = [
    on("boutique") && {
      id: "buy",
      label: "Acheter du matériel",
      icon: SECTION_ICONS.boutique,
      onClick: () => navigate("boutique"),
    },
    on("marketplace") && {
      id: "pro",
      label: "Trouver un pro",
      icon: SECTION_ICONS.marketplace,
      onClick: () => navigate("marketplace"),
    },
    on("academy") && {
      id: "learn",
      label: "Me former",
      icon: SECTION_ICONS.academy,
      onClick: () => navigate("academy"),
    },
    { id: "quote", label: quotesOpen ? "Demander un devis" : "Nous contacter", icon: FileText, onClick: onQuote },
    on("boutique") && { id: "track", label: "Suivre ma commande", icon: Package, onClick: trackOrder },
    {
      id: "whatsapp",
      label: "Parler sur WhatsApp",
      icon: MessageCircle,
      href: welcomeWhatsAppLink(config.contacts?.whatsapp || ""),
    },
  ];
  const tiles = all.filter((t): t is Tile => !!t);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (runSiteSearch(query, navigate)) setQuery("");
  };

  return (
    <section aria-labelledby="home-app-title">
      <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-gold-800">Bienvenue</p>
      <h1 id="home-app-title" className="mt-1 font-display text-[26px] font-extrabold leading-tight text-navy-900">
        Que voulez-vous faire ?
      </h1>

      <form onSubmit={submit} role="search" className="relative mt-4">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={100}
          enterKeyHint="search"
          aria-label="Rechercher sur le site"
          placeholder="Caméra, électricien, formation…"
          className="h-[50px] w-full rounded-2xl border border-ink-200 bg-white pl-11 pr-4 text-[15px] text-navy-900 shadow-card placeholder:text-ink-400 focus:border-navy-900 focus:outline-none"
        />
      </form>

      <nav aria-label="Actions principales" className="mt-4">
        <ul className="grid grid-cols-2 gap-3">
          {tiles.map((t) => {
            const body = (
              <>
                {t.href ? (
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-500/10 text-success-500"
                  >
                    <t.icon className="h-[18px] w-[18px]" strokeWidth={ICON_STROKE} />
                  </span>
                ) : (
                  <IconTile icon={t.icon} size="sm" />
                )}
                <span className={LABEL_CLASS}>{t.label}</span>
              </>
            );
            return (
              <li key={t.id}>
                {t.href ? (
                  <a href={t.href} target="_blank" rel="noopener noreferrer" className={TILE_CLASS}>
                    {body}
                  </a>
                ) : (
                  <button type="button" onClick={t.onClick} className={TILE_CLASS}>
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </section>
  );
};
