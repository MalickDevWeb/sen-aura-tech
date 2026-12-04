/**
 * Espace « Équipe » : les réservations marketplace ne sont préchargées à la connexion que pour le super-administrateur.
 * Un membre qui a « prestations.reservations : lire » les charge en ouvrant l'onglet (GET /api/db/bookings, autorisé
 * par le serveur grâce à cette permission). Le super-administrateur garde la copie de session déjà chargée.
 */
import { useEffect, useState } from "react";
import { sessionData } from "@/shared/shell";
import type { BookingDTO } from "@/services/api/contracts";
import { shopApi } from "@/services/api/endpoints/shop";

export function useMemberBookings(member: boolean): BookingDTO[] {
  const [loaded, setLoaded] = useState<BookingDTO[] | null>(null);

  useEffect(() => {
    if (!member) return;
    let alive = true;
    void shopApi.adminListBookings().then((res) => {
      if (alive && res.ok && Array.isArray(res.data?.bookings)) setLoaded(res.data.bookings as unknown as BookingDTO[]);
    });
    return () => {
      alive = false;
    };
  }, [member]);

  return member && loaded ? loaded : sessionData.bookings;
}
