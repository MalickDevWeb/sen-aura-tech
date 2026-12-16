import React, { useState } from "react";
import { Button, Card } from "@/shared/ui";
import { LegacyAdminDocumentsTab } from "./LegacyAdminDocumentsTab";
import { PrivateAdminDocumentsTab } from "./PrivateAdminDocumentsTab";

export const AdminDocumentsTab: React.FC = () => {
  const [active, setActive] = useState<"private" | "legacy">("private");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Espaces de documents">
        <Button
          role="tab"
          aria-selected={active === "private"}
          variant={active === "private" ? "primary" : "outline"}
          onClick={() => setActive("private")}
        >
          Coffre privé
        </Button>
        <Button
          role="tab"
          aria-selected={active === "legacy"}
          variant={active === "legacy" ? "primary" : "outline"}
          onClick={() => setActive("legacy")}
        >
          Ancienne bibliothèque (non privée)
        </Button>
      </div>
      <div role="tabpanel">
        {active === "private" ? <PrivateAdminDocumentsTab /> : <LegacyAdminDocumentsTab />}
      </div>
      {active === "legacy" && (
        <Card className="border-gold-200 bg-gold-50/60">
          <p className="text-[13px] leading-5 text-navy-900">
            Les anciens fichiers restent liés à leur stockage externe. Même retiré de cette bibliothèque, un fichier
            dont le lien était public peut rester accessible chez le fournisseur. Déposez les documents sensibles dans
            le coffre privé et vérifiez séparément les anciens liens.
          </p>
        </Card>
      )}
    </div>
  );
};
