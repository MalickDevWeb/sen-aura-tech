/** Prestations v1 (mappers/prestations.ts) : mission vue par l'admin, réservation vue par son client. */
import { call, check, jiti, keeps, login } from "./_harness.mjs";

const pr = await jiti.import("@/services/api/mappers/prestations.ts");

const rustMission = {
  id: "MIS-42",
  title: "Pose de prises",
  description: "Quatre prises étanches",
  client_name: "Ousmane Faye",
  client_phone: "",
  location: "Point E, Dakar",
  region: "Dakar",
  pole: "Électricité",
  reward_fcfa: "40000",
  scheduled_date: "2026-12-10T09:00:00Z",
  status: "annulee",
  is_direct: false,
  client_price_fcfa: "65000.00",
  payment_status: "a_encaisser",
  cancelled_at: "2026-12-04T10:00:00Z",
  cancel_reason: "Le client a trouvé une solution.",
  created_at: "2026-12-01T08:00:00Z",
};
const m = pr.toMission(rustMission);
check(m.clientPriceFCFA === 65000 && m.rewardFCFA === 40000, "montants NUMERIC (texte) → nombres");
check(m.status === "ANNULEE" && m.paymentStatus === "A_ENCAISSER", "statuts : casse corrigée");
check(
  m.cancelReason === "Le client a trouvé une solution." && m.cancelledAt.startsWith("2026-12-04"),
  "motif et date d'annulation",
);
check(m.interrupted === undefined, "mission simplement annulée : interrupted absent");
check(
  pr.toMission({ ...rustMission, interrupted: "true" }).interrupted === true,
  "mission interrompue : interrupted vrai",
);
const proView = pr.toMission({ ...rustMission, client_price_fcfa: null, payment_status: "paid?" });
check(
  proView.clientPriceFCFA === undefined && proView.paymentStatus === undefined,
  "vue prestataire / règlement illisible → champs absents (jamais un faux « payé »)",
);

const b = pr.toClientBooking({
  id: "RES-1",
  status: "annulee",
  cancelled_by: "client",
  cancel_reason: "Reporté",
  can_cancel: "false",
});
check(
  b.status === "ANNULEE" && b.cancelledBy === "CLIENT" && b.canCancel === false,
  "réservation annulée par le client",
);
const odd = pr.toClientBooking({ id: "RES-2", status: "en_attente", cancelled_by: "voisin" });
check(
  odd.canCancel === false && odd.cancelledBy === undefined,
  "canCancel absent → pas d'annulation ; auteur inconnu → absent",
);

/* ---------------- Faux serveur : aucune valeur du contrat perdue ---------------- */
await login("771000009", "9999");
const missions = (await call("GET", "/api/pro/missions")).data.missions;
keeps(missions, missions.map(pr.toMission), `missions vues par l'admin (${missions.length})`);
await login("771000001", "1111");
const bookings = (await call("GET", "/api/client/bookings")).data.bookings;
keeps(bookings, bookings.map(pr.toClientBooking), `réservations du client (${bookings.length})`);
check(
  bookings.every((x) => typeof x.canCancel === "boolean"),
  "chaque réservation du client porte canCancel",
);
