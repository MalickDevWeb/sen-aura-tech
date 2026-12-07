import { createElement, useRef, type ChangeEvent } from "react";
import type { AdminProfile } from "../../../hooks/useAdminData";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import type { useNotice } from "@/shared/ui";
import { ROLE_LABELS } from "../../../types";

export function useProfileTrash(
  remove: (id: string, pin: string) => Promise<string | null>,
  confirm: ReturnType<typeof useAdminConfirm>["confirm"],
  notify: ReturnType<typeof useNotice>["notify"],
) {
  const pinRef = useRef("");

  return (profile: AdminProfile) => {
    pinRef.current = "";
    return confirm({
      title: "Supprimer ce profil ?",
      message: `Le profil ${ROLE_LABELS[profile.profile_type] ?? profile.profile_type} de ${profile.full_name || "l'utilisateur"} et ses abonnements seront déplacés dans la corbeille. Le compte est conservé.`,
      content: createElement(
        "div",
        { className: "space-y-2" },
        createElement(
          "label",
          { htmlFor: "admin-profile-trash-pin", className: "block text-sm font-semibold" },
          "PIN de confirmation (4 chiffres)",
        ),
        createElement("input", {
          id: "admin-profile-trash-pin",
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
      danger: true,
      onConfirm: async () => {
        const currentPin = pinRef.current;
        if (!/^\d{4}$/.test(currentPin)) return notify("error", "Saisissez le PIN de confirmation (4 chiffres).");
        const error = await remove(profile.id, currentPin);
        pinRef.current = "";
        notify(error ? "error" : "success", error ?? "Profil déplacé dans la corbeille.");
      },
    });
  };
}
