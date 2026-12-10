/**
 * Administration → Paiements : encaissements, factures, reversements et moyens de paiement (Wave, Orange Money).
 * Espace « Équipe » : seules les sections que le rôle peut lire sont proposées.
 */
import React, { useState } from "react";
import { useAllowed, type RightSpec } from "@/shared/shell";
import { Tabs } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { PaymentsSection } from "./PaymentsSection";
import { PayoutsSection } from "./PayoutsSection";
import { PaymentMethodsSection } from "./PaymentMethodsSection";
import { InvoicesSection } from "./InvoicesSection";
import { DonationsSection } from "./DonationsSection";

type Section = "payments" | "donations" | "invoices" | "payouts" | "methods";

/** Sections et droit de lecture de chacune (moyens de paiement : ressource réservée au super-administrateur). */
const SECTIONS: { id: Section; label: string; need: RightSpec }[] = [
  { id: "payments", label: "Encaissements", need: ["paiements.paiements", "lire"] },
  { id: "donations", label: "Dons", need: ["paiements.paiements", "lire"] },
  { id: "invoices", label: "Factures", need: ["documents.factures", "lire"] },
  { id: "payouts", label: "Reversements", need: ["paiements.reversements", "lire"] },
  { id: "methods", label: "Moyens de paiement", need: ["paiements.moyens", "lire"] },
];

export const AdminPaymentsTab: React.FC = () => {
  const sections = useAllowed(SECTIONS);
  const [chosen, setSection] = useState<Section>("payments");
  const section = sections.some((s) => s.id === chosen) ? chosen : sections[0]?.id;
  return (
    <div className="space-y-5">
      <TabHeader
        title="Paiements"
        subtitle="Wave et Orange Money : paiements à confirmer ou annuler, remboursements, factures, retraits à verser et configuration des opérateurs."
      />
      {sections.length > 1 && <Tabs<Section> items={sections} value={section ?? "payments"} onChange={setSection} />}
      {section === "payments" && <PaymentsSection />}
      {section === "donations" && <DonationsSection />}
      {section === "invoices" && <InvoicesSection />}
      {section === "payouts" && <PayoutsSection />}
      {section === "methods" && <PaymentMethodsSection />}
    </div>
  );
};
