/**
 * Missions et réservations : prix client à la publication, annulation d'une mission par l'admin
 * (POST /api/v1/prestations/admin/missions/:id/annulation), fiche inactive à l'acceptation (403) et annulation
 * d'une réservation par son client (POST /api/v1/prestations/client/reservations/:id/annulation).
 */
const PUBLISH = "/api/v1/prestations/admin/missions";

export default async function ({ call, login, check, jiti }) {
  console.log("Missions et réservations : annulations");
  const enc = encodeURIComponent;
  const cancelMission = (id, body) => call("POST", `${PUBLISH}/${enc(id)}/annulation`, body);
  const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const base = {
    category: "Électricité",
    title: "Pose de prises extérieures étanches",
    description: "Quatre prises étanches IP66 à poser sur la terrasse, avec protection différentielle dédiée.",
    clientName: "Ousmane Faye",
    clientPhone: "77 645 20 11",
    region: "Dakar",
    address: "Point E, rue 4, Dakar",
    rewardFCFA: 40000,
    scheduledDate: day(2),
  };

  // Publication : prix client enregistré ; forcé à 0 pour une mission issue d'un devis ; devis annulé → 409
  await login("771000009", "9999");
  const priced = await call("POST", PUBLISH, { ...base, clientPriceFCFA: 65000 });
  const m1 = priced.data?.mission;
  check(
    priced.status === 201 && m1?.clientPriceFCFA === 65000 && m1.paymentStatus === "A_ENCAISSER",
    "mission publiée avec un prix client (à encaisser)",
    `${priced.status} ${priced.error}`,
  );
  const fromQuote = await call("POST", PUBLISH, { ...base, devisId: "DEV-2026-0004", clientPriceFCFA: 90000 });
  check(
    fromQuote.status === 201 &&
      fromQuote.data.mission.clientPriceFCFA === 0 &&
      fromQuote.data.mission.paymentStatus === "SANS_OBJET",
    "mission issue d'un devis : prix client forcé à 0",
    `${fromQuote.status} ${fromQuote.error}`,
  );
  const cancelledQuote = await call("POST", PUBLISH, { ...base, devisId: "DEV-2026-0005" });
  check(
    cancelledQuote.status === 409 &&
      cancelledQuote.error === "Ce devis a été annulé : aucune mission ne peut plus en être publiée.",
    "devis annulé : publication refusée (409)",
    `${cancelledQuote.status} ${cancelledQuote.error}`,
  );
  const badPrice = await call("POST", PUBLISH, { ...base, clientPriceFCFA: -1 });
  check(badPrice.status === 400 && !!badPrice.data?.fieldErrors?.clientPriceFCFA, "prix client négatif : 400");

  // Annulation d'une mission DISPONIBLE : rôle, motif, succès, idempotence
  await login("771000002", "2222");
  check(
    (await cancelMission(m1.id, { reason: "Je ne suis pas disponible." })).status === 403,
    "prestataire : annulation refusée (403)",
  );
  const proView = (await call("GET", "/api/pro/missions")).data?.missions?.find((m) => m.id === m1.id);
  check(
    !!proView && proView.clientPriceFCFA === undefined && proView.paymentStatus === undefined,
    "prix client et règlement cachés au prestataire",
  );
  await login("771000009", "9999");
  check(
    (await cancelMission("MIS-INCONNUE", { reason: "Motif quelconque." })).status === 404,
    "mission inconnue : 404",
  );
  const short = await cancelMission(m1.id, { reason: "ok" });
  check(
    short.status === 400 && short.error === "Indiquez le motif de l'annulation (5 caractères minimum).",
    "motif trop court : 400",
  );
  const done = await cancelMission(m1.id, { reason: "Le client a trouvé une solution." });
  check(
    done.ok &&
      done.data.mission.status === "ANNULEE" &&
      done.data.mission.cancelReason === "Le client a trouvé une solution.",
    "admin : mission DISPONIBLE annulée (motif, date)",
    done.error,
  );
  const again = await cancelMission(m1.id, { reason: "Autre motif envoyé." });
  check(
    again.ok && again.data.mission.cancelReason === "Le client a trouvé une solution.",
    "déjà annulée : même réponse",
  );

  // Fiche inactive (abonnement échu) : 403 à l'acceptation, avec un code pour l'écran
  const direct = (await call("POST", PUBLISH, { ...base, title: "Dépannage d'un tableau", proId: "PRO-MD-001" })).data
    .mission;
  const { db, commit } = await jiti.import("@/services/api/transport/mock/db.ts");
  const row = db().profiles.find((p) => p.user_id === "usr-test-pro" && p.profile_type === "PROFESSIONAL");
  const saved = row.subscriptions.map((s) => ({ ...s }));
  row.subscriptions.forEach((s) => (s.status = "EXPIRED"));
  commit();
  await login("771000002", "2222");
  const refused = await call("POST", `/api/pro/missions/${enc(direct.id)}/accept`);
  check(
    refused.status === 403 &&
      refused.data?.code === "FICHE_INACTIVE" &&
      refused.error.startsWith("Votre fiche Marketplace est suspendue"),
    "fiche inactive : acceptation refusée (403 FICHE_INACTIVE)",
    `${refused.status} ${refused.error}`,
  );
  row.subscriptions = saved;
  commit();
  const accepted = await call("POST", `/api/pro/missions/${enc(direct.id)}/accept`);
  check(
    accepted.ok && accepted.data.mission.status === "ACCEPTEE",
    "abonnement rétabli : mission acceptée",
    accepted.error,
  );
  await call("PUT", `/api/pro/missions/${enc(direct.id)}/status`, { status: "EN_ROUTE" });
  await login("771000009", "9999");
  const started = await cancelMission(direct.id, { reason: "Le client annule au dernier moment." });
  check(
    started.status === 409 &&
      started.error === "Cette mission a déjà commencé ou est close : elle ne peut plus être annulée.",
    "mission en route : annulation refusée (409)",
    `${started.status} ${started.error}`,
  );

  // Interruption d'une mission déjà partie : rien crédité ni encaissé, ANNULEE + interrupted
  const interrupt = (id, body) => call("POST", `${PUBLISH}/${enc(id)}/interruption`, body);
  const notGone = await interrupt(fromQuote.data.mission.id, { reason: "Le client a changé d'avis." });
  check(
    notGone.status === 409 && notGone.error.startsWith("Seule une mission en route, sur site ou en travaux"),
    "mission pas encore partie : interruption refusée (409)",
    `${notGone.status} ${notGone.error}`,
  );
  check((await interrupt(direct.id, { reason: "non" })).status === 400, "interruption sans vrai motif : 400");
  const stopped = await interrupt(direct.id, { reason: "Client absent au rendez-vous, injoignable." });
  check(
    stopped.ok &&
      stopped.data.mission.status === "ANNULEE" &&
      stopped.data.mission.interrupted === true &&
      stopped.data.mission.paymentStatus === "SANS_OBJET",
    "admin : mission en route interrompue (ANNULEE, interrupted)",
    stopped.error,
  );
  const stoppedAgain = await interrupt(direct.id, { reason: "Deuxième envoi du motif." });
  check(
    stoppedAgain.ok && stoppedAgain.data.mission.cancelReason === stopped.data.mission.cancelReason,
    "déjà interrompue : même réponse",
  );
  const audited = await call("GET", "/api/admin/audit-log?action=ADMIN_MISSION_INTERRUPTED");
  check(
    audited.data?.entries?.some((e) => e.targetId === direct.id),
    "action journalisée ADMIN_MISSION_INTERRUPTED",
  );

  // Réservation du client : canCancel, annulation, autre client, déjà annulée
  await login("771000001", "4826");
  const booked = await call("POST", "/api/marketplace/book", {
    proId: "PRO-MD-001",
    date: day(5),
    time: "10:30",
    address: "Sacré-Cœur 3, villa 12, Dakar",
    description: "Vérification de l'installation électrique avant emménagement.",
  });
  const bookingId = booked.data?.booking?.id;
  check(booked.ok && !!bookingId, "client : réservation créée", booked.error);
  const listed = (await call("GET", "/api/client/bookings")).data?.bookings?.find((b) => b.id === bookingId);
  check(listed?.canCancel === true, "réservation EN_ATTENTE : canCancel");
  const tooLong = await call("POST", `/api/v1/prestations/client/reservations/${enc(bookingId)}/annulation`, {
    reason: "x".repeat(501),
  });
  check(tooLong.status === 400 && tooLong.error === "Le motif : 500 caractères maximum.", "motif trop long : 400");
  await login("771000008", "8888");
  const other = await call("POST", `/api/v1/prestations/client/reservations/${enc(bookingId)}/annulation`, {});
  check(other.status === 404 && other.error === "Réservation introuvable.", "réservation d'un autre client : 404");
  await login("771000001", "4826");
  const ok = await call("POST", `/api/v1/prestations/client/reservations/${enc(bookingId)}/annulation`, {
    reason: "Déménagement reporté.",
  });
  check(
    ok.ok &&
      ok.data.booking.status === "ANNULEE" &&
      ok.data.booking.cancelledBy === "CLIENT" &&
      ok.data.booking.canCancel === false,
    "client : réservation annulée (cancelledBy CLIENT)",
    ok.error,
  );
  const twice = await call("POST", `/api/v1/prestations/client/reservations/${enc(bookingId)}/annulation`, {});
  check(twice.status === 409, "réservation déjà annulée : 409");
}
