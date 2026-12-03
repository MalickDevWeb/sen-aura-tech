import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Info, MessageSquare } from "lucide-react";
import { Button, ConfirmDialog, Dialog, Textarea } from "@/shared/ui";
import { useStableHandler } from "@/shared/hooks/useStableHandler";

// ============================================================
// Boîte de dialogue universelle (remplace alert / confirm / prompt natifs).
// Repose sur le système unique de fenêtres : Dialog / ConfirmDialog.
// ============================================================

export type DialogType = "prompt" | "confirm" | "alert" | "info";

interface CustomDialogProps {
  isOpen: boolean;
  type: DialogType;
  title: string;
  message: string;
  placeholder?: string;
  defaultValue?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: (value?: string) => void;
  onCancel?: () => void;
  danger?: boolean;
}

export const CustomDialog: React.FC<CustomDialogProps> = ({
  isOpen,
  type,
  title,
  message,
  placeholder = "",
  defaultValue = "",
  confirmLabel,
  cancelLabel = "Annuler",
  onConfirm,
  onCancel,
  danger = false,
}) => {
  const [inputValue, setInputValue] = useState(defaultValue);

  useEffect(() => {
    setInputValue(defaultValue);
  }, [defaultValue, isOpen]);

  // Sans onCancel, fermer la fenêtre vaut validation (simple information).
  const close = useStableHandler(() => (onCancel ? onCancel() : onConfirm()));

  if (type === "confirm") {
    return (
      <ConfirmDialog
        open={isOpen}
        onClose={close}
        onConfirm={() => onConfirm()}
        title={title}
        message={message}
        confirmLabel={confirmLabel ?? "Confirmer"}
        danger={danger}
      />
    );
  }

  if (type === "prompt") {
    const submit = (e?: React.FormEvent) => {
      e?.preventDefault();
      onConfirm(inputValue);
    };
    return (
      <Dialog
        open={isOpen}
        onClose={close}
        size="sm"
        title={
          <span className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-gold-600" aria-hidden="true" />
            {title}
          </span>
        }
        description={message}
      >
        <form onSubmit={submit} className="space-y-6">
          <Textarea
            aria-label={title}
            value={inputValue}
            rows={3}
            placeholder={placeholder}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              // Entrée valide, Maj+Entrée ajoute une ligne
              if (e.key === "Enter" && !e.shiftKey) submit(e);
            }}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {onCancel && (
              <Button variant="ghost" onClick={onCancel}>
                {cancelLabel}
              </Button>
            )}
            <Button type="submit" variant={danger ? "danger" : "primary"}>
              {confirmLabel ?? "Valider"}
            </Button>
          </div>
        </form>
      </Dialog>
    );
  }

  // alert / info : un seul bouton
  const Icon = type === "alert" ? CheckCircle2 : Info;
  return (
    <Dialog
      open={isOpen}
      onClose={close}
      size="sm"
      title={
        <span className="flex items-center gap-2">
          <Icon
            className={`h-5 w-5 ${danger ? "text-danger-500" : type === "alert" ? "text-success-500" : "text-navy-700"}`}
            aria-hidden="true"
          />
          {title}
        </span>
      }
      description={<span className="whitespace-pre-line">{message}</span>}
      footer={
        <Button variant={danger ? "danger" : "primary"} onClick={() => onConfirm()} data-autofocus>
          {confirmLabel ?? "Compris"}
        </Button>
      }
    >
      {null}
    </Dialog>
  );
};

// ============================================================
// Hook impératif : const { openDialog, dialog } = useDialog();
//   await openDialog({ type: "confirm", ... }) → "" si validé, undefined si annulé
//   await openDialog({ type: "prompt", ... })  → texte saisi, undefined si annulé
// ============================================================

interface DialogState extends Omit<CustomDialogProps, "isOpen" | "onConfirm" | "onCancel"> {
  resolve?: (value?: string) => void;
}

export function useDialog() {
  const [state, setState] = useState<DialogState & { isOpen: boolean }>({
    isOpen: false,
    type: "alert",
    title: "",
    message: "",
  });
  // La promesse en attente est gardée hors du rendu pour être résolue une seule fois.
  const resolver = useRef<((value?: string) => void) | undefined>(undefined);

  const openDialog = (opts: DialogState): Promise<string | undefined> => {
    return new Promise((resolve) => {
      resolver.current?.(undefined);
      resolver.current = resolve;
      setState({ ...opts, isOpen: true, resolve });
    });
  };

  const settle = (value: string | undefined) => {
    const resolve = resolver.current;
    resolver.current = undefined;
    setState((s) => ({ ...s, isOpen: false }));
    resolve?.(value);
  };

  const { resolve: _resolve, ...props } = state;

  const dialog = (
    <CustomDialog {...props} onConfirm={(value) => settle(value ?? "")} onCancel={() => settle(undefined)} />
  );

  return { openDialog, dialog };
}
