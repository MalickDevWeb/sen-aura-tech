/**
 * Parcours « devis accepté » : un client demande un devis par le formulaire public (quotesApi.submit, renvoi idempotent),
 * l'admin le voit, le met à l'étude et publie une proposition chiffrée (lignes recalculées), le client la voit et
 * l'accepte ; le PDF du devis (fabriqué par le navigateur) est archivé et listé dans « Mes documents » du client ;
 * refus métier (sans proposition, autre compte, décision déjà prise, suppression d'un devis accepté).
 * Identifiants partagés avec 40-devis-b et -c : etat.devis = { client, temoin, accepte, facture, moyen }.
 */
const pause = () => new Promise((r) => setTimeout(r, 1500));
async function patienter(fn, bon, essais = 10) {
  let r;
  for (let i = 0; i < essais; i++) {
    r = await fn();
    if (bon(r)) return r;
    await pause();
  }
  return r;
}
const detail = (r) => `${r?.status} ${r?.error ?? ""}`;

export default async function ({ jiti, call, request, login, deconnecter, nouveauCompte, check, etat }) {
  const { quotesApi } = await jiti.import("@/services/api/endpoints/quotes.ts");
  const { documentsApi } = await jiti.import("@/services/api/endpoints/documents.ts");

  const client = await nouveauCompte("CLIENT", "Recette Client Devis");
  const temoin = await nouveauCompte("CLIENT", "Recette Client Témoin");
  etat.devis = { client, temoin };

  // 1. Demande de devis, comme le formulaire (QuoteModal → sendQuoteRequest)
  await login(client);
  const demande = {
    pole: "SOLUTIONS_NUMERIQUES",
    serviceTitle: `Recette Site vitrine ${Date.now()}`,
    projectType: "Site web",
    description: "Recette : site vitrine de cinq pages, formulaire de contact et paiement Wave intégré.",
    options: ["Paiement en ligne", "Multilingue"],
    budgetFCFA: 750000,
    timeframe: "1 à 3 mois",
    region: "Dakar",
    userName: "Recette Client Devis",
    userPhone: client.phone,
  };
  const depot = await quotesApi.submit(demande);
  const id = depot.data?.quoteId;
  check(
    depot.status === 201 && /^DEV-\d{4}-\d{4,}$/.test(id ?? "") && depot.data?.quote?.status === "EN_ATTENTE",
    "client : demande de devis enregistrée (201, DEV-AAAA-NNNN, EN_ATTENTE)",
    detail(depot),
  );
  check(
    depot.data?.quote?.userId === client.id,
    "le devis appartient au compte de la session",
    depot.data?.quote?.userId,
  );
  // Double clic : même clé Idempotency-Key (gardée par le transport) → la première réponse est rejouée.
  const rejeu = await quotesApi.submit(demande);
  check(
    rejeu.status === 201 && rejeu.data?.quote?.id === id,
    "double envoi (même clé) : réponse rejouée, même devis",
    detail(rejeu),
  );
  // Nouvel envoi (autre clé, même contenu, moins de 10 min) : détection de doublon du serveur.
  const doublon = await request("POST", "/api/quotes/submit", {
    body: demande,
    idempotencyKey: `recette-${Date.now()}`,
  });
  check(
    doublon.status === 200 && doublon.data?.duplicate === true && doublon.data?.quote?.id === id,
    "même demande renvoyée (autre clé) : 200 duplicate, même devis",
    detail(doublon),
  );
  const mes = await quotesApi.list();
  check(
    mes.ok && mes.data?.quotes.filter((q) => q.id === id).length === 1,
    "client : son devis listé une seule fois",
    detail(mes),
  );
  const espace = await call("GET", "/api/v1/devis/client/devis");
  check(
    espace.ok && espace.data?.quotes?.some((q) => q.id === id),
    "client : devis dans son espace (client/devis)",
    detail(espace),
  );
  const interdit = await quotesApi.listAll();
  check(interdit.status === 403, "client : liste admin refusée (403)", detail(interdit));
  const etudeClient = await quotesApi.startReview(id);
  check(etudeClient.status === 403, "client : mise à l'étude refusée (403)", detail(etudeClient));
  const tropTot = await quotesApi.decide(id, "ACCEPTE");
  check(
    tropTot.status === 409 && tropTot.error === "Ce devis n'a pas encore de proposition chiffrée.",
    "client : accepter sans proposition → 409",
    detail(tropTot),
  );

  // 2. Admin : voit la demande, la met à l'étude, publie la proposition
  await login("ADMIN");
  const vue = await patienter(
    () => quotesApi.listAll(),
    (r) => r.data?.quotes?.some((q) => q.id === id),
  );
  check(
    vue.data?.quotes?.some((q) => q.id === id),
    "admin : la demande apparaît dans tous les devis",
    detail(vue),
  );
  const etude = await quotesApi.startReview(id);
  check(etude.ok && etude.data?.quote?.status === "EN_ETUDE", "admin : devis mis à l'étude (EN_ETUDE)", detail(etude));
  const etude2 = await quotesApi.startReview(id);
  check(
    etude2.status === 409 && etude2.error === "Seule une demande en attente peut être mise à l'étude.",
    "admin : remettre à l'étude → 409",
    detail(etude2),
  );
  const invalide = await quotesApi.publishProposal(id, { proposalAmountFCFA: 0 });
  check(invalide.status === 400, "admin : proposition à 0 FCFA refusée (400)", detail(invalide));
  const validUntil = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const lignes = [
    { description: "Recette Conception graphique", quantity: 1, unitPriceFCFA: 250000, totalFCFA: 250000 },
    { description: "Recette Développement des pages", quantity: 5, unitPriceFCFA: 80000, totalFCFA: 1 },
  ];
  const proposition = await quotesApi.publishProposal(id, {
    proposalAmountFCFA: 650000,
    items: lignes,
    adminNotes: "Recette : acompte de 50 % à la commande.",
    validUntil,
    assignedExpertName: "Recette Chef de projet",
    assignedExpertPhone: "+221 70 533 46 11",
  });
  const pq = proposition.data?.quote;
  check(
    proposition.ok &&
      pq?.status === "PROPOSITION_ENVOYEE" &&
      pq?.clientDecision === "PENDING" &&
      pq?.proposalAmountFCFA === 650000,
    "admin : proposition publiée (PROPOSITION_ENVOYEE, PENDING, 650 000 FCFA)",
    detail(proposition),
  );
  check(
    pq?.items?.[1]?.totalFCFA === 400000,
    "ligne recalculée par le serveur (5 × 80 000)",
    JSON.stringify(pq?.items),
  );

  // 3. Le client voit la proposition et l'accepte ; le témoin n'y a pas accès
  await login(temoin);
  const chezTemoin = await quotesApi.list();
  check(
    chezTemoin.ok && !chezTemoin.data?.quotes.some((q) => q.id === id),
    "autre client : ne voit pas le devis",
    detail(chezTemoin),
  );
  const volee = await quotesApi.decide(id, "ACCEPTE");
  check(
    volee.status === 403 && volee.error === "Ce devis ne vous appartient pas.",
    "autre client : accepter le devis d'un autre → 403",
    detail(volee),
  );
  await login(client);
  const recu = await patienter(
    () => quotesApi.list(),
    (r) => r.data?.quotes?.find((q) => q.id === id)?.status === "PROPOSITION_ENVOYEE",
  );
  const vueClient = recu.data?.quotes?.find((q) => q.id === id);
  check(
    vueClient?.status === "PROPOSITION_ENVOYEE" &&
      vueClient?.items?.length === 2 &&
      vueClient?.proposalAmountFCFA === 650000,
    "client : voit la proposition chiffrée (2 lignes, montant)",
    JSON.stringify(vueClient?.status),
  );
  const accepte = await quotesApi.decide(id, "ACCEPTE", "Recette : bon pour accord.");
  check(
    accepte.ok && accepte.data?.quote?.status === "VALIDE" && accepte.data?.quote?.clientDecision === "ACCEPTED",
    "client : proposition acceptée (VALIDE, ACCEPTED)",
    detail(accepte),
  );
  const encore = await quotesApi.decide(id, "REFUSE");
  check(
    encore.status === 409 && encore.error === "Votre décision a déjà été enregistrée pour ce devis.",
    "client : refuser après acceptation → 409",
    detail(encore),
  );
  const suppr = await quotesApi.remove(id);
  check(suppr.status === 409, "client : supprimer un devis accepté → 409", detail(suppr));
  etat.devis.accepte = id;

  // 4. PDF du devis (fabriqué par le navigateur, archivé : documentsApi.archive), visible du client seul
  const pdf = `https://res.cloudinary.com/recette/raw/upload/Recette_Devis_${id}.pdf`;
  const lienFaux = await documentsApi.archive({
    documentType: "quote",
    documentId: id,
    url: "http://exemple.sn/devis.pdf",
  });
  check(
    lienFaux.status === 400 && lienFaux.error === "Lien du PDF invalide (https:// attendu).",
    "archive : lien non https refusé (400)",
    detail(lienFaux),
  );
  const archive = await documentsApi.archive({
    documentType: "quote",
    documentId: id,
    url: pdf,
    publicId: `recette/Recette_Devis_${id}`,
  });
  check(archive.status === 201 && !!archive.data?.archiveId, "client : PDF du devis archivé (201)", detail(archive));
  const docs = await patienter(
    () => documentsApi.mine("quote"),
    (r) => r.data?.documents?.some((d) => d.documentId === id),
  );
  const doc = docs.data?.documents?.find((d) => d.documentId === id);
  check(
    doc?.status === "DISPONIBLE" && doc?.url === pdf,
    "client : PDF du devis téléchargeable dans « Mes documents »",
    detail(docs),
  );
}
