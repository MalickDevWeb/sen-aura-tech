/** Paiements : commande sans compte (payeur identifié par son téléphone pour initier et suivre le paiement). */
export default async function ({ call, request, check, jiti }) {
  console.log("Paiements (commande invitée)");
  const { setAuthToken } = await jiti.import("@/services/api/transport/token.ts");
  const { writeSessionCookie } = await jiti.import("@/services/api/transport/mock/session.ts");
  const P = "/api/v1/paiements";
  const panier = {
    items: [{ productId: "PROD-ST-003", quantity: 1 }],
    paymentMethod: "wave",
    customer: { address: "Rue 12, Sicap Liberté, Dakar" },
  };
  setAuthToken(null);
  writeSessionCookie(null);
  const invite = await request("POST", "/api/checkout/process", {
    body: { ...panier, customer: { ...panier.customer, fullName: "Khady Sarr", phone: "77 654 32 10" } },
  });
  const ref = invite.data?.order?.id;
  const g1 = await request("POST", `${P}/paiements`, {
    body: { purpose: "EXPRESS_ORDER", reference: ref, method: "orange_money", phone: "776543210" },
  });
  check(g1.status === 201, "invité : initier avec son téléphone", `${g1.status} ${g1.error}`);
  const g2 = await request("POST", `${P}/paiements`, {
    body: { purpose: "ORDER", reference: ref, method: "wave", phone: "770000001" },
  });
  check(g2.status === 403, "invité : autre téléphone refusé (403)", `${g2.status}`);
  const gId = g1.data?.payment.id;
  check((await call("GET", `${P}/paiements/${gId}`)).status === 401, "invité : suivi sans téléphone → 401");
  check((await call("GET", `${P}/paiements/${gId}?phone=776543210`)).ok, "invité : suivi avec son téléphone");
}
