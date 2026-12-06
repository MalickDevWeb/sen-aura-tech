/** Listes du tableau de bord que le serveur n'a pas rendues : dit clairement, avec « Réessayer » (jamais un 0 muet). */
import React from "react";
import { RefreshCw } from "lucide-react";
import { Button, Notice } from "@/shared/ui";

export const DashboardLoadNotice: React.FC<{ failures: string[]; onRetry: () => void }> = ({ failures, onRetry }) =>
  failures.length ? (
    <Notice
      tone="error"
      className="mb-4"
      title="Certaines données n'ont pas pu être chargées"
      action={
        <Button size="sm" variant="outline" icon={<RefreshCw className="h-4 w-4" />} onClick={onRetry}>
          Réessayer
        </Button>
      }
    >
      Listes concernées : {failures.join(", ")}. Les chiffres affichés peuvent être incomplets.
    </Notice>
  ) : null;
