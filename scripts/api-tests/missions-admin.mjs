// Publication de missions par l'admin : POST /api/v1/prestations/admin/missions (contrat prestations-v1).
const PATH = "/api/v1/prestations/admin/missions";

export default async function ({ call, request, login, check }) {
  console.log("Missions publiées par l'admin");
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const base = {
    category: "Électricité",
    title: "Remplacement d'un tableau électrique",
    description: "Tableau vétuste à remplacer par un tableau 4 rangées avec différentiels 30 mA.",
    clientName: "Ndèye Fall",
    clientPhone: "77 512 33 40",
    region: "Dakar",
    address: "Liberté 6, Dakar",
    rewardFCFA: 85000,
    scheduledDate: tomorrow,
  };

  await login("771000009", "9999");
  const open = await request("POST", PATH, { body: base });
  check(
    open.ok && open.status === 201 && open.data?.mission?.status === "DISPONIBLE" && !open.data.mission.isDirect,
    "admin : mission ouverte publiée (201, DISPONIBLE)",
    `${open.status} ${open.error}`,
  );
  const direct = await call("POST", PATH, { ...base, title: "Dépannage d'un disjoncteur", proId: "PRO-MD-001" });
  check(
    direct.status === 201 && direct.data?.mission?.isDirect === true,
    "mission adressée à Moussa Diop",
    direct.error,
  );
  const other = await call("POST", PATH, { ...base, proId: "PRO-002" });
  check(
    other.status === 422 && other.error === "Mission hors de la spécialité de ce prestataire.",
    "destinataire d'une autre spécialité : refusé (422)",
    `${other.status} ${other.error}`,
  );
  const ghost = await call("POST", PATH, { ...base, proId: "PRO-INCONNU" });
  check(ghost.status === 404 && ghost.error === "Ce professionnel est introuvable.", "prestataire inconnu : 404");
  const noQuote = await call("POST", PATH, { ...base, devisId: "DEV-INCONNU" });
  check(noQuote.status === 404 && noQuote.error === "Devis introuvable.", "devis inconnu : 404");
  const fromQuote = await call("POST", PATH, {
    devisId: "DEV-2026-0003",
    category: "Réseau & Fibre",
    rewardFCFA: 400000,
    scheduledDate: tomorrow,
  });
  check(
    fromQuote.status === 201 &&
      fromQuote.data?.mission?.title === "Audit de sécurité informatique" &&
      fromQuote.data.mission.clientName === "Mariama Diallo",
    "mission tirée d'un devis accepté (champs repris du devis)",
    `${fromQuote.status} ${fromQuote.error}`,
  );
  const bad = await call("POST", PATH, { ...base, title: "x", rewardFCFA: -5, scheduledDate: "2020-01-01" });
  check(
    bad.status === 400 && !!bad.data?.fieldErrors?.title && !!bad.data.fieldErrors.scheduledDate,
    "champs invalides : 400 + fieldErrors",
    `${bad.status} ${bad.error}`,
  );

  await login("771000002", "2222");
  const missions = (await call("GET", "/api/pro/missions")).data?.missions || [];
  check(
    missions.some((m) => m.id === open.data?.mission?.id) && missions.some((m) => m.id === direct.data?.mission?.id),
    "le prestataire voit la mission ouverte de sa spécialité et celle qui lui est adressée",
  );
  check(
    !missions.some((m) => m.id === fromQuote.data?.mission?.id),
    "mission d'une autre spécialité invisible pour lui",
  );
  const accepted = await call("POST", `/api/pro/missions/${direct.data?.mission?.id}/accept`);
  check(accepted.ok && accepted.data?.mission?.status === "ACCEPTEE", "il accepte la mission adressée", accepted.error);
  const denied = await call("POST", PATH, base);
  check(denied.status === 403, "prestataire : publication refusée (403)", `${denied.status}`);
}
