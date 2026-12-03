/** Vue d'ensemble (admin) : raccourci « Parcourir les espaces » (lecture seule). */
import React from "react";
import { ArrowRight, Eye } from "lucide-react";
import { Button, Card } from "@/shared/ui";

export const SpacesShortcutCard: React.FC<{ onBrowse: () => void }> = ({ onBrowse }) => (
  <Card padding="lg" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
        <Eye className="h-5 w-5" />
      </span>
      <div>
        <h3 className="text-[15px] font-bold text-navy-900">Parcourir les espaces</h3>
        <p className="mt-0.5 text-[13px] text-ink-600">
          Ouvrez l'espace Client, Pro, Vendeur, Formateur, Ambassadeur ou Partenaire tel que son titulaire le voit
          (lecture seule).
        </p>
      </div>
    </div>
    <Button
      size="sm"
      variant="soft"
      iconRight={<ArrowRight className="h-4 w-4" />}
      onClick={onBrowse}
      className="shrink-0"
    >
      Parcourir
    </Button>
  </Card>
);
