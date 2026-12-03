/** Espaces client / prestataire et tickets (mappers/workspace.ts) : réponse type Rust/Postgres et faux serveur. */
import { call, check, jiti, keeps, login, same } from "./_harness.mjs";

const w = await jiti.import("@/services/api/mappers/workspace.ts");

/* ---------------- Tickets ---------------- */
const ticket = w.toSupportTicket({
  id: "TCK-009",
  user_id: "u1",
  user_name: "Awa Ndiaye",
  subject: "Commande",
  pole: "boutique",
  priority: "haute",
  status: "en_cours",
  messages: [{ sender: "Awa", text: "Bonjour", timestamp: 1764770000000 }, null],
  category: null,
  created_at: "2026-12-02T10:00:00Z",
  updated_at: null,
});
check(
  ticket.pole === "BOUTIQUE" && ticket.priority === "Haute" && ticket.status === "EN_COURS",
  "ticket : valeurs fermées, casse corrigée",
);
check(
  ticket.messages.length === 1 && ticket.messages[0].timestamp.startsWith("2025-12-03"),
  "messages : élément illisible écarté, epoch (ms) → ISO",
);
const oddTicket = w.toTicket({ id: "TCK-X", status: "CLOSED", priority: "P1", pole: "??" });
check(
  oddTicket.status === "OUVERT" && oddTicket.priority === "Moyenne" && same(oddTicket.messages, []),
  "ticket inconnu → OUVERT (jamais « résolu »), priorité Moyenne",
);

/* ---------------- Espace client ---------------- */
const order = w.toClientOrder({
  id: "CMD-1",
  total_fcfa: "98000",
  payment_status: "paid",
  payment_method: "ORANGE_MONEY",
  status: "livree",
  items: [{ quantity: "2", product: { id: "p1", name: "Licence", price_fcfa: "49000" } }],
});
check(
  order.totalFCFA === 98000 && order.items[0].product.priceFCFA === 49000 && order.items[0].quantity === 2,
  "commande client : montants et quantité en texte",
);
check(
  order.paymentStatus === "EN_ATTENTE" && order.paymentMethod === "orange_money" && order.status === "LIVREE",
  "commande client : paiement illisible → EN_ATTENTE, statut logistique lu",
);
const stats = w.toClientStats({ quotes: "2", total_paid_fcfa: "712000", open_tickets: null });
check(
  stats.quotes === 2 && stats.totalPaidFCFA === 712000 && stats.openTickets === 0,
  "statistiques client : nombres en texte, null → 0",
);
const course = w.toClientCourse({
  id: "CRS-1",
  title: "Python",
  level: "débutant",
  enrollment_id: "ENR-1",
  progress_percent: "45",
  enrolled_at: "2026-10-24",
});
check(
  course.enrollmentId === "ENR-1" && course.progressPercent === 45 && course.level === "Débutant",
  "formation suivie : inscription et progression",
);

/* ---------------- Espace prestataire ---------------- */
const mission = w.toProMission({
  id: "MIS-1",
  title: "Dépannage",
  reward_fcfa: "25000",
  status: "travaux_en_cours",
  is_direct: 1,
  scheduled_date: "2026-12-04",
  accepted_at: null,
});
check(
  mission.rewardFCFA === 25000 &&
    mission.status === "TRAVAUX_EN_COURS" &&
    mission.isDirect === true &&
    !("acceptedAt" in mission),
  "mission : montant, statut, booléen 1",
);
check(
  w.toProMission({ id: "MIS-X", status: "DONE" }).status === "DISPONIBLE",
  "statut de mission inconnu → DISPONIBLE (jamais « terminée »)",
);
const payout = w.toProPayout({
  id: "PRET-9",
  amount_fcfa: "40000",
  payment_method: "orange_money",
  status: "processing",
  created_at: "2026-12-02T10:00:00Z",
});
check(
  payout.amountFCFA === 40000 &&
    payout.paymentMethod === "ORANGE_MONEY" &&
    payout.transactionRef === "PRET-9" &&
    payout.requestedAt === "2026-12-02T10:00:00Z",
  "retrait : montant, moyen, référence = id, ancienne date created_at",
);
check(payout.status === "EN_ATTENTE", "statut de retrait inconnu → EN_ATTENTE (jamais un faux « payé »)");
const profile = w.toProProfile({
  id: "PRO-1",
  user_id: "u2",
  full_name: "Moussa Diop",
  coverage_areas: ["Dakar"],
  available: false,
  profile_status: "active",
  hourly_rate_fcfa: "7500",
  exists: true,
});
check(
  profile.isOnline === false &&
    profile.profileStatus === "ACTIVE" &&
    profile.hourlyRateFCFA === 7500 &&
    same(profile.coverageAreas, ["Dakar"]),
  "fiche pro : ancien nom available → isOnline, statut, tarif",
);
check(
  w.toProProfile({ id: "PRO-2", profile_status: "VALIDATED" }).profileStatus === "PENDING",
  "statut de fiche inconnu → PENDING (jamais un faux profil validé)",
);
const item = w.toPortfolioItem({
  id: "PF-1",
  estimated_cost_fcfa: "1250000",
  main_media_type: "VIDEO",
  gallery_images: null,
  is_active: null,
});
check(
  item.estimatedCostFCFA === 1250000 &&
    item.mainMediaType === "video" &&
    same(item.galleryImages, []) &&
    item.isActive === true,
  "réalisation : coût, type de média, galerie vide, visible par défaut",
);

/* ---------------- Faux serveur : aucune valeur du contrat perdue ---------------- */
await login("771000001", "1111");
const get = async (path) => (await call("GET", path)).data;
const tickets = (await get("/api/tickets")).tickets;
keeps(tickets, tickets.map(w.toSupportTicket), `tickets du client (${tickets.length})`);
const cTickets = (await get("/api/client/tickets")).tickets;
keeps(cTickets, cTickets.map(w.toClientTicket), `tickets de l'espace client (${cTickets.length})`);
const cOrders = (await get("/api/client/orders")).orders;
keeps(cOrders, cOrders.map(w.toClientOrder), `commandes de l'espace client (${cOrders.length})`);
const cCourses = (await get("/api/client/courses")).courses;
keeps(cCourses, cCourses.map(w.toClientCourse), `formations de l'espace client (${cCourses.length})`);
const cStats = (await get("/api/client/stats")).stats;
keeps(cStats, w.toClientStats(cStats), "statistiques de l'espace client");
await login("771000002", "2222");
const pProfile = (await get("/api/pro/profile")).profile;
keeps(pProfile, w.toProProfile(pProfile), "fiche du prestataire");
const missions = (await get("/api/pro/missions")).missions;
keeps(missions, missions.map(w.toProMission), `missions du prestataire (${missions.length})`);
const pStats = (await get("/api/pro/stats")).stats;
keeps(pStats, w.toProStats(pStats), "statistiques du prestataire");
const money = await get("/api/pro/earnings");
keeps(money.earnings, w.toProEarnings(money.earnings), "gains du prestataire");
keeps(
  money.payoutHistory,
  money.payoutHistory.map(w.toProPayout),
  `retraits du prestataire (${money.payoutHistory.length})`,
);
const portfolio = (await get("/api/pro/portfolio")).portfolio;
keeps(portfolio, portfolio.map(w.toPortfolioItem), `réalisations du prestataire (${portfolio.length})`);
await login("771000009", "9999");
const aTickets = (await get("/api/tickets")).tickets;
keeps(aTickets, aTickets.map(w.toSupportTicket), `tickets admin (${aTickets.length})`);
