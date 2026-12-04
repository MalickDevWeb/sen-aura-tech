/** Administration → Paiements : encaissements, factures, reversements et moyens de paiement (Wave, Orange Money). */
import React, { useState } from "react";
import { Tabs } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { PaymentsSection } from "./PaymentsSection";
import { PayoutsSection } from "./PayoutsSection";
import { PaymentMethodsSection } from "./PaymentMethodsSection";
import { InvoicesSection } from "./InvoicesSection";

type Section = "payments" | "invoices" | "payouts" | "methods";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "payments", label: "Encaissements" },
  { id: "invoices", label: "Factures" },
  { id: "payouts", label: "Reversements" },
  { id: "methods", label: "Moyens de paiement" },
];

export const AdminPaymentsTab: React.FC = () => {
  const [section, setSection] = useState<Section>("payments");
  return (
    <div className="space-y-5">
      <TabHeader
        title="Paiements"
        subtitle="Wave et Orange Money : paiements à confirmer ou annuler, remboursements, factures, retraits à verser et configuration des opérateurs."
      />
      <Tabs<Section> items={SECTIONS} value={section} onChange={setSection} />
      {section === "payments" && <PaymentsSection />}
      {section === "invoices" && <InvoicesSection />}
      {section === "payouts" && <PayoutsSection />}
      {section === "methods" && <PaymentMethodsSection />}
    </div>
  );
};
