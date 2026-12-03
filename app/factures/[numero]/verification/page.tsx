import type { Metadata } from "next";
import App from "@/app/App";
import { metadataForTab } from "@/app/router/seo";

/**
 * Vérification publique d'une facture (/factures/<numéro>/verification) : cible du QR code imprimé sur chaque
 * facture. Même application que le reste du site ; la page lit le numéro dans l'adresse.
 */
export async function generateMetadata({ params }: { params: Promise<{ numero: string }> }): Promise<Metadata> {
  const { numero } = await params;
  const base = metadataForTab("verification_facture");
  let label = numero;
  try {
    label = decodeURIComponent(numero);
  } catch {
    // numéro mal encodé : affiché tel quel
  }
  return { ...base, title: `Vérification de la facture ${label.slice(0, 40)}` };
}

export default function InvoiceVerificationRoute() {
  return <App initialTab="verification_facture" />;
}
