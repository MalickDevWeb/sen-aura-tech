import React from "react";
import { Handshake } from "lucide-react";
import { AmbassadorAdminPage } from "@/features/ambassadors";
import { useCan } from "@/shared/shell";
import { Button, Card } from "@/shared/ui";
import type { AdminDashboardProps } from "../../types";

/**
 * Onglet « Ambassadeurs » de l'administration : supervision du programme (module ambassador),
 * et accès à la gestion des partenaires (onglet « partners », si le membre peut lire les partenaires).
 */
export const AdminAmbassadorsTab: React.FC<AdminDashboardProps> = ({ setAdminTab }) => {
  const canSeePartners = useCan("partenaires.partenaires", "lire");
  return (
    <div className="space-y-5">
      {canSeePartners && (
        <Card padding="md" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-[13.5px] text-ink-600">
            <Handshake className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
            Les entreprises partenaires (revendeurs, centres de formation) se valident dans l'onglet Partenaires.
          </p>
          <Button size="sm" variant="soft" onClick={() => setAdminTab("partners")} className="shrink-0">
            Gérer les partenaires
          </Button>
        </Card>
      )}
      <AmbassadorAdminPage />
    </div>
  );
};
