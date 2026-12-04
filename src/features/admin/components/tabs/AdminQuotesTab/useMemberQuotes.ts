/**
 * Espace « Équipe » : la liste des devis n'est préchargée à la connexion que pour le super-administrateur ; un membre
 * qui a « devis.devis : lire » la charge en ouvrant l'onglet (GET /api/db/quotes, filtrée par le serveur).
 */
import { useEffect } from "react";
import type { QuoteRequestDTO } from "@/services/api/contracts";
import { quotesApi } from "@/services/api/endpoints/quotes";

export function useMemberQuotes(member: boolean, setQuotes: (quotes: QuoteRequestDTO[]) => void) {
  useEffect(() => {
    if (!member) return;
    let alive = true;
    void quotesApi.listAll().then((res) => {
      if (alive && res.ok && Array.isArray(res.data?.quotes))
        setQuotes(res.data.quotes as unknown as QuoteRequestDTO[]);
    });
    return () => {
      alive = false;
    };
    // Chargement à l'ouverture de l'onglet seulement : le setter du parent n'est pas une dépendance.
  }, [member]);
}
