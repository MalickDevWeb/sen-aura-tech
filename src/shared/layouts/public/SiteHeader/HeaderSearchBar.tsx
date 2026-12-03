import React from "react";
import { Search } from "lucide-react";

interface HeaderSearchBarProps {
  searchInput: React.RefObject<HTMLInputElement | null>;
  query: string;
  setQuery: (q: string) => void;
  submitSearch: (e: React.FormEvent) => void;
}

/** Barre de recherche dépliée sous l'en-tête. */
export const HeaderSearchBar: React.FC<HeaderSearchBarProps> = ({ searchInput, query, setQuery, submitSearch }) => (
        <div className="border-t border-ink-100 bg-white">
          <form onSubmit={submitSearch} className="mx-auto flex max-w-[720px] items-center gap-2 px-5 py-3">
            <input
              ref={searchInput}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={100}
              placeholder="Rechercher un service… (ex : plombier à Dakar, formation React, caméra IP)"
              className="h-11 flex-1 rounded-full border border-ink-200 bg-ink-50 px-5 text-[14px] text-navy-900 placeholder:text-ink-400 focus:border-navy-900 focus:outline-none"
            />
            <button type="submit" aria-label="Lancer la recherche" className="flex h-11 w-11 items-center justify-center rounded-full bg-gold-500 text-navy-950">
              <Search className="h-4 w-4" />
            </button>
          </form>
        </div>
);
