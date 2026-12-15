import React from "react";
import { adminUserCreateSchema } from "@/services/api/contract/domains/admin";
import { AdminFormDialog } from "../../AdminFormDialog";
import { NEW_USER_FIELDS } from "./userColumns";

type CreateUserDialogProps = Pick<React.ComponentProps<typeof AdminFormDialog>, "open" | "onClose" | "onSubmit">;

export const CreateUserDialog: React.FC<CreateUserDialogProps> = ({ open, onClose, onSubmit }) => (
  <AdminFormDialog
    open={open}
    onClose={onClose}
    title="Nouveau compte"
    description="Un code PIN initial est généré par le serveur ; communiquez-le à l'utilisateur de façon sécurisée."
    fields={NEW_USER_FIELDS}
    schema={adminUserCreateSchema}
    submitLabel="Créer le compte"
    onSubmit={onSubmit}
  />
);
