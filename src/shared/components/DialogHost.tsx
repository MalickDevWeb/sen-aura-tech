/**
 * Hôte unique des fenêtres ouvertes avec `confirmAction`, `alertInfo` et `askText` (@/shared/shell).
 * Monté une fois par la coque ; réutilise les fenêtres existantes (même apparence partout).
 */
import { ActionConfirmModal } from "./ActionConfirmModal";
import { CustomDialog } from "./CustomDialog";
import { closeDialog, useOpenDialog } from "@/shared/shell/dialogs";

export function DialogHost() {
  const dialog = useOpenDialog();

  if (dialog?.kind === "text") {
    const o = dialog.options;
    return (
      <CustomDialog
        isOpen
        type="prompt"
        title={o.title}
        message={o.message}
        placeholder={o.placeholder}
        defaultValue={o.defaultValue || ""}
        confirmLabel="Valider"
        cancelLabel="Annuler"
        onConfirm={(value) => closeDialog(value ?? "")}
        onCancel={() => closeDialog(undefined)}
      />
    );
  }

  return (
    <ActionConfirmModal
      config={
        dialog?.kind === "confirm"
          ? { ...dialog.options, onConfirm: () => closeDialog(true), onCancel: () => closeDialog(false) }
          : null
      }
      onClose={() => closeDialog(false)}
    />
  );
}
