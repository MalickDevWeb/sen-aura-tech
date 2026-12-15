import React from "react";
import { Plus } from "lucide-react";
import type { ServiceOfferDTO } from "@/services/api/contract/types";
import { WORKSPACE_LIMITS } from "@/services/api/contract/domains/workspace";
import { Button } from "@/shared/ui";
import { ServiceOfferCard } from "./ServiceOfferCard";

type Props = {
  offers: ServiceOfferDTO[];
  onChange: React.Dispatch<React.SetStateAction<ServiceOfferDTO[]>>;
};

const newOffer = (): ServiceOfferDTO => ({
  id: crypto.randomUUID(),
  title: "",
  description: "",
  pricingMode: "QUOTE",
  photos: [],
  videos: [],
  isActive: true,
  isArchived: false,
});

export const ServiceOffersEditor: React.FC<Props> = ({ offers, onChange }) => {
  const activeCount = offers.filter((offer) => !offer.isArchived).length;
  return (
    <section className="space-y-3 rounded-xl border border-ink-100 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-bold text-navy-900">Mes prestations</h3>
          <p className="text-xs text-ink-600">
            Mini-catalogue de services, sans stock ni panier. {activeCount}/{WORKSPACE_LIMITS.maxServiceOffers} offres.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="soft"
          disabled={activeCount >= WORKSPACE_LIMITS.maxServiceOffers}
          icon={<Plus className="h-4 w-4" />}
          onClick={() => onChange((current) => [...current, newOffer()])}
        >
          Ajouter
        </Button>
      </div>
      {offers.map((offer) => (
        <ServiceOfferCard key={offer.id} offer={offer} onChange={onChange} />
      ))}
    </section>
  );
};
