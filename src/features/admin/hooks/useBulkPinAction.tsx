import { createElement, useCallback, useRef, type ChangeEvent } from "react";
import type { useNotice } from "@/shared/ui";
import { useAdminConfirm } from "./useAdminFeedback";

type NotifyFn = ReturnType<typeof useNotice>["notify"];

/**
 * Demande une seule fois le code PIN administrateur (4 chiffres) dans une modale de confirmation,
 * puis exécute une action groupée (suppression / purge / mise en corbeille).
 */
export function useBulkPinAction(
  confirm: ReturnType<typeof useAdminConfirm>["confirm"],
  notify: NotifyFn,
) {
  const pinRef = useRef("");

  return useCallback(
    (opts: {
      title: string;
      message: string;
      confirmLabel: string;
      danger?: boolean;
      onConfirm: (pin: string) => Promise<void>;
    }) => {
      pinRef.current = "";
      return confirm({
        title: opts.title,
        message: opts.message,
        content: createElement(
          "div",
          { className: "space-y-2" },
          createElement(
            "label",
            { htmlFor: "admin-bulk-pin", className: "block text-sm font-semibold" },
            "Code PIN administrateur (4 chiffres)",
          ),
          createElement("input", {
            id: "admin-bulk-pin",
            type: "text",
            inputMode: "numeric",
            autoComplete: "off",
            autoCorrect: "off",
            autoCapitalize: "off",
            spellCheck: false,
            maxLength: 4,
            defaultValue: "",
            onChange: (event: ChangeEvent<HTMLInputElement>) => {
              const nextPin = event.target.value.replace(/\D/g, "").slice(0, 4);
              event.target.value = nextPin;
              pinRef.current = nextPin;
            },
            className: "w-full rounded-xl border border-ink-200 px-3 py-2 font-mono text-lg tracking-[0.35em]",
          }),
        ),
        danger: opts.danger ?? true,
        confirmLabel: opts.confirmLabel,
        onConfirm: async () => {
          const currentPin = pinRef.current;
          if (!/^\d{4}$/.test(currentPin)) {
            notify("error", "Saisissez le code PIN administrateur (4 chiffres).");
            return;
          }
          pinRef.current = "";
          await opts.onConfirm(currentPin);
        },
      });
    },
    [confirm, notify],
  );
}
