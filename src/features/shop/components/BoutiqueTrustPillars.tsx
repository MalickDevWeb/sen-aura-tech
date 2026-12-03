import React from "react";
import { CreditCard, PhoneCall, ShieldCheck, Truck } from "lucide-react";
import { cardClass } from "@/shared/ui";

const PILLARS = [
  {
    icon: Truck,
    title: "Livraison rapide 24/48 h",
    text: "Dakar, Thiès, Saint-Louis et toutes les régions du Sénégal.",
  },
  { icon: ShieldCheck, title: "Matériel 100 % original", text: "Produits sous garantie constructeur certifiée." },
  { icon: CreditCard, title: "Paiement mobile", text: "Wave, Orange Money, Free Money et virement." },
  { icon: PhoneCall, title: "Support & devis pro", text: "Facture proforma NINEA pour les entreprises." },
];

export const BoutiqueTrustPillars: React.FC = () => (
  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
    {PILLARS.map(({ icon: Icon, title, text }) => (
      <li key={title} className={`${cardClass} flex items-start gap-3 p-4`}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[14px] font-bold text-navy-900">{title}</p>
          <p className="mt-0.5 text-[12.5px] text-ink-600">{text}</p>
        </div>
      </li>
    ))}
  </ul>
);
