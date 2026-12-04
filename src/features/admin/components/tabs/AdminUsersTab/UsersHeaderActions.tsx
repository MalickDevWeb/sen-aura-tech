/**
 * Boutons d'en-tête de « Comptes & rôles » : raccourci vers Équipe & droits (création des rôles sur mesure,
 * réservée au super-administrateur) et vers « Parcourir les espaces ».
 */
import React from "react";
import { LayoutGrid, UserCog } from "lucide-react";
import { Button } from "@/shared/ui";

export const UsersHeaderActions: React.FC<{
  canManageRoles: boolean;
  canBrowseSpaces: boolean;
  setAdminTab: (tab: string) => void;
}> = ({ canManageRoles, canBrowseSpaces, setAdminTab }) => {
  if (!canManageRoles && !canBrowseSpaces) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {canManageRoles && (
        <Button size="sm" variant="soft" icon={<UserCog className="h-4 w-4" />} onClick={() => setAdminTab("team")}>
          Créer et gérer les rôles
        </Button>
      )}
      {canBrowseSpaces && (
        <Button
          size="sm"
          variant="soft"
          icon={<LayoutGrid className="h-4 w-4" />}
          onClick={() => setAdminTab("spaces")}
        >
          Parcourir les espaces
        </Button>
      )}
    </div>
  );
};
