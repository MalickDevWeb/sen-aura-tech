/** Mise en page commune des pages de paiement : carte centrée sur fond clair. */
import React, { useEffect, useState } from "react";
import { Card, Container } from "@/shared/ui";

export const PaymentLayout: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="min-h-[70vh] bg-ink-50 py-10 sm:py-16">
    <Container>
      <Card padding="lg" className="mx-auto max-w-xl">
        <h1 className="mb-5 text-[22px] font-extrabold text-navy-900">{title}</h1>
        {children}
      </Card>
    </Container>
  </div>
);

/**
 * Paramètre `paiement` de l'adresse (identifiant ou référence PAY-…). Lu après le montage : le serveur ne connaît pas
 * l'adresse du navigateur, le premier rendu doit donc être le même des deux côtés. `null` tant qu'il n'est pas lu.
 */
export function usePaymentIdFromUrl(): string | null {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    setId(new URLSearchParams(window.location.search).get("paiement")?.trim() ?? "");
  }, []);
  return id;
}
