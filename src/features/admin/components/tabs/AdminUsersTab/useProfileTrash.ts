import { createElement, useState, type ChangeEvent } from "react";
import type { AdminProfile } from "../../../hooks/useAdminData";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import type { useNotice } from "@/shared/ui";
import { ROLE_LABELS } from "../../../types";

export function useProfileTrash(
  remove: (id: string, pin: string) => Promise<string | null>,
  confirm: ReturnType<typeof useAdminConfirm>["confirm"],
  notify: ReturnType<typeof useNotice>["notify"],
) {
  const [pin, setPin] = useState("");

  return (profile: AdminProfile) => {
    setPin("");
    return confirm({
      title: "Supprimer ce profil ?",
      message: `Le profil ${ROLE_LABELS[profile.profile_type] ?? profile.profile_type} de ${profile.full_name || "l'utilisateur"} et ses abonnements seront déplacés dans la corbeille. Le compte est conservé.`,
      content: createElement(
        "div",
        { className: "space-y-2" },
        createElement(
          "label",
          { htmlFor: "admin-profile-trash-pin", className: "block text-sm font-semibold" },
          "Code PIN administrateur",
        ),
        createElement("input", {
          id: "admin-profile-trash-pin",
          type: "password",
          inputMode: "numeric",
          maxLength: 6,
          value: pin,
          onChange: (event: ChangeEvent<HTMLInputElement>) => setPin(event.target.value),
          className: "w-full rounded-xl border border-ink-200 px-3 py-2",
        }),
      ),
      danger: true,
      onConfirm: async () => {
        if (!/^\d{4,6}$/.test(pin)) return notify("error", "Saisissez le code PIN administrateur (4 à 6 chiffres).");
        const error = await remove(profile.id, pin);
        setPin("");
        notify(error ? "error" : "success", error ?? "Profil déplacé dans la corbeille.");
      },
    });
  };
}
