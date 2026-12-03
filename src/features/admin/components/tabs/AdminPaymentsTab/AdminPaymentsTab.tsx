/** Administration → Paiements : encaissements, reversements et moyens de paiement (Wave, Orange Money). */
import React, { useState } from "react";
import { Tabs } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { PaymentsSection } from "./PaymentsSection";
import { PayoutsSection } from "./PayoutsSection";
import { PaymentMethodsSection } from "./PaymentMethodsSection";

type Section = "payments" | "payouts" | "methods";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "payments", label: "Encaissements" },
  { id: "payouts", label: "Reversements" },
  { id: "methods", label: "Moyens de paiement" },
];

export const AdminPaymentsTab: React.FC = () => {
  const [section, setSection] = useState<Section>("payments");
  return (
    <div className="space-y-5">
      <TabHeader
        title="Paiements"
        subtitle="Wave et Orange Money : paiements à confirmer, remboursements, retraits à verser et configuration des opérateurs."
      />
      <Tabs<Section> items={SECTIONS} value={section} onChange={setSection} />
      {section === "payments" && <PaymentsSection />}
      {section === "payouts" && <PayoutsSection />}
      {section === "methods" && <PaymentMethodsSection />}
    </div>
  );
};
