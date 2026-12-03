/**
 * Accueil — bloc MOBILE ET TABLETTE (< lg), sous le bandeau : recherche, chiffres clés, grille compacte des pôles.
 * Maquettes mobiles (planches 1 et 2). Sur ordinateur ce bloc n'existe pas : l'accueil reste inchangé.
 */
import React, { useState } from "react";
import { LayoutGrid, Rocket, Search, Star, Users } from "lucide-react";
import { routeSearch, useOpenServiceLinks } from "@/shared/layouts/public/site-nav";
import { IconTile, ICON_STROKE } from "@/shared/ui/IconTile";
import { useHomeSection } from "../useHomeSection";
import type { HeroStat } from "./HomeHero";

const STAT_ICONS = { rocket: Rocket, users: Users, handshake: LayoutGrid, star: Star };

interface HomeMobileHighlightsProps {
  stats: HeroStat[];
  onNavigate: (tab: string) => void;
}

export const HomeMobileHighlights: React.FC<HomeMobileHighlightsProps> = ({ stats, onNavigate }) => {
  const services = useOpenServiceLinks();
  const sec = useHomeSection("services");
  const [query, setQuery] = useState("");
  // La grille « Nos 6 Pôles » suit déjà les pôles : le chiffre « pôles d'expertise » ferait doublon
  const shown = stats.filter((s) => s.icon !== "handshake").slice(0, 3);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // Même nettoyage que la recherche de l'en-tête : texte brut, 100 caractères max
    const clean = query
      .replace(/[<>\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 100);
    if (!clean) return;
    onNavigate(routeSearch(clean));
  };

  return (
    <div className="lg:hidden mx-auto max-w-[640px] px-4 pt-4 sm:px-6">
      <form onSubmit={submit} role="search" className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={100}
          enterKeyHint="search"
          aria-label="Rechercher un service"
          placeholder="Rechercher un service…"
          className="h-12 w-full rounded-2xl border border-ink-200 bg-white pl-11 pr-4 text-[14.5px] text-navy-900 shadow-card placeholder:text-ink-400 focus:border-navy-900 focus:outline-none"
        />
      </form>

      {shown.length > 0 && (
        <ul className="mt-4 grid grid-cols-3 gap-2.5" aria-label="Chiffres clés">
          {shown.map((s) => {
            const Icon = STAT_ICONS[s.icon];
            return (
              <li
                key={s.label}
                className="flex flex-col items-center rounded-2xl border border-ink-100 bg-white px-2 py-3 text-center shadow-card"
              >
                <Icon className="h-5 w-5 text-navy-900" strokeWidth={ICON_STROKE} aria-hidden="true" />
                <span className="mt-1 text-[18px] font-extrabold leading-tight text-navy-900">{s.value}</span>
                <span className="text-[11.5px] leading-tight text-ink-600">{s.label}</span>
              </li>
            );
          })}
        </ul>
      )}

      {sec.enabled && services.length > 0 && (
        <section aria-labelledby="home-poles-mobile" className="mt-6">
          <h2 id="home-poles-mobile" className="text-center font-display text-[19px] font-extrabold text-navy-900">
            {services.length === 6 ? "Nos 6 Pôles" : "Nos pôles"}
          </h2>
          <ul className="mt-3 grid grid-cols-3 gap-2.5">
            {services.map((s) => (
              <li key={s.tab}>
                <button
                  type="button"
                  onClick={() => onNavigate(s.tab)}
                  className="flex h-full min-h-[96px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-ink-100 bg-white px-1.5 py-3 text-center shadow-card transition-colors active:bg-ink-50"
                >
                  {s.icon && <IconTile icon={s.icon} size="sm" />}
                  <span className="text-[12px] font-semibold leading-tight text-navy-900">{s.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
