/** Factures et documents (contexte documents, routes v1) : mes documents, détail, vérification publique. */
export default async function ({ call, login, check, jiti }) {
  console.log("Factures & documents");
  const { setAuthToken } = await jiti.import("@/services/api/transport/token.ts");
  const { writeSessionCookie } = await jiti.import("@/services/api/transport/mock/session.ts");
  const { documentsApi } = await jiti.import("@/services/api/endpoints/documents.ts");
  const logout = () => {
    setAuthToken(null);
    writeSessionCookie(null);
  };

  // Client (PIN modifié plus haut dans test-mock-api.mjs)
  await login("771000001", "4826");
  const mine = await call("GET", "/api/v1/documents/documents");
  const invoices = (mine.data?.documents || []).filter((d) => d.documentType === "invoice");
  check(mine.ok && invoices.length >= 2, "le client voit ses factures de commande", mine.error);
  check(
    mine.data?.count === mine.data?.documents?.length,
    "count = nombre de documents",
    `${mine.data?.count} / ${mine.data?.documents?.length}`,
  );
  const paid = invoices.find((d) => d.paymentStatus === "PAYEE");
  check(!!paid && paid.totalFCFA > 0, "facture payée avec montant et statut", JSON.stringify(paid));
  const onlyInvoices = await call("GET", "/api/v1/documents/documents?type=invoice");
  check(
    onlyInvoices.ok && onlyInvoices.data.documents.every((d) => d.documentType === "invoice"),
    "filtre ?type=invoice",
    onlyInvoices.error,
  );
  const badType = await call("GET", "/api/v1/documents/documents?type=contrat");
  check(
    badType.status === 400 && !!badType.data?.fieldErrors?.type,
    "type inconnu : refusé (400 + fieldErrors)",
    `${badType.status}`,
  );

  const numero = paid?.documentId || "FAC-0000-0000";
  const detail = await documentsApi.invoice(numero);
  check(
    detail.ok && detail.data.invoice.invoiceNumber === numero && detail.data.invoice.items.length > 0,
    "détail de sa facture (passé par le mappeur)",
    detail.error,
  );
  check(
    !!detail.data?.invoice.verificationUrl?.endsWith(`/factures/${numero}/verification`),
    "lien de vérification : /factures/<numéro>/verification",
    detail.data?.invoice.verificationUrl,
  );
  check((await call("GET", `/api/v1/documents/factures/${numero.toLowerCase()}`)).ok, "numéro en minuscules accepté");

  // Un autre compte : 404 (aucune distinction avec une facture inconnue)
  await login("771000008", "8888");
  const other = await call("GET", `/api/v1/documents/factures/${numero}`);
  check(
    other.status === 404 && other.error === "Facture introuvable.",
    "facture d'un autre compte : 404",
    `${other.status} ${other.error}`,
  );
  const partnerDocs = await call("GET", "/api/v1/documents/documents");
  check(
    partnerDocs.ok && !partnerDocs.data.documents.some((d) => d.documentId === numero),
    "le partenaire ne voit pas les factures du client",
  );

  // Admin : voit tout
  await login("771000009", "9999");
  const adminDetail = await call("GET", `/api/v1/documents/factures/${numero}`);
  check(adminDetail.ok, "l'admin lit la facture du client", adminDetail.error);
  const adminDocs = await call("GET", "/api/v1/documents/documents?type=invoice");
  check(
    adminDocs.ok && adminDocs.data.count > invoices.length,
    "l'admin voit les factures de tous les comptes",
    `${adminDocs.data?.count} / ${invoices.length}`,
  );

  // Vérification publique : sans session, sans donnée personnelle
  logout();
  check((await call("GET", "/api/v1/documents/documents")).status === 401, "mes documents sans session : 401");
  check((await call("GET", `/api/v1/documents/factures/${numero}`)).status === 401, "détail sans session : 401");
  const verif = await call("GET", `/api/v1/documents/factures/${numero}/verification`);
  const v = verif.data?.verification || {};
  check(
    verif.ok && v.valid === true && v.invoiceNumber === numero && v.paymentStatus === "PAYEE" && v.totalFCFA > 0,
    "vérification publique : facture authentique",
    verif.error,
  );
  check(v.clientName === "A. Ndiaye", "nom du client abrégé", v.clientName);
  const text = JSON.stringify(verif.data);
  check(
    !/77 100 00 01|@|Sacré-Cœur/.test(text) && !("clientInfo" in v) && !("items" in v),
    "aucun téléphone, e-mail, adresse ni ligne de facture",
    text,
  );
  const unknown = await call("GET", "/api/v1/documents/factures/FAC-1999-9999/verification");
  check(
    unknown.status === 404 && unknown.error === "Facture introuvable.",
    "numéro inconnu : 404",
    `${unknown.status}`,
  );
  const malformed = await call("GET", "/api/v1/documents/factures/n'importe-quoi/verification");
  check(malformed.status === 404, "numéro mal formé : 404", `${malformed.status}`);
}
