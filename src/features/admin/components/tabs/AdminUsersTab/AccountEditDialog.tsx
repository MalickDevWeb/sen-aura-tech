import React from "react";
import { AdminFormDialog } from "../../AdminFormDialog";
import type { AdminSubmitResult } from "../../AdminFormDialog";
import type { AdminUserRow } from "../../../hooks/useAdminData";

export function AccountEditDialog({
  user,
  onClose,
  onSubmit,
}: {
  user: AdminUserRow | null;
  onClose: () => void;
  onSubmit: (
    values: Record<string, string>,
    data: { fullName: string; phone: string; email?: string; region: string },
  ) => Promise<AdminSubmitResult>;
}) {
  return (
    <AdminFormDialog
      open={!!user}
      onClose={onClose}
      title="Modifier les identifiants"
      description="Mettez à jour le nom, le téléphone, l’e-mail ou la région du compte."
      fields={[
        { name: "fullName", label: "Nom complet", required: true, min: 2 },
        { name: "phone", label: "Téléphone", type: "tel", required: true },
        { name: "email", label: "E-mail", type: "email" },
        { name: "region", label: "Région", required: true, min: 2 },
      ]}
      initial={
        user ? { fullName: user.name, phone: user.phone, email: user.email ?? "", region: user.region } : undefined
      }
      submitLabel="Enregistrer"
      onSubmit={onSubmit}
    />
  );
}
