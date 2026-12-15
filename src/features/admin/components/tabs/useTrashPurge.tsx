import { getSession } from "@/shared/shell";
import { adminApi } from "@/services/api/endpoints/admin";
import type { AdminTrashItemDTO } from "@/services/api/contract/domains/admin";

interface TrashPurgeOptions {
  purgeCoursesEnabled: boolean;
  notify: (tone: "success" | "error", text: string) => void;
  confirmWithPin: (options: {
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: (pin: string) => Promise<void>;
  }) => void;
  reload: () => Promise<void>;
}

export function useTrashPurge({ purgeCoursesEnabled, notify, confirmWithPin, reload }: TrashPurgeOptions) {
  const peutPurger = (item: AdminTrashItemDTO) =>
    (item.entityType === "USER" && item.id !== getSession().user.id) ||
    item.entityType === "AMBASSADOR" ||
    (item.entityType === "COURSE" && purgeCoursesEnabled);

  const purge = (item: AdminTrashItemDTO) =>
    confirmWithPin({
      title: "Suppression définitive",
      message:
        item.entityType === "COURSE"
          ? `« ${item.label} » sera effacée si elle ne possède aucune inscription ni aucun devoir lié. Cette action est irréversible.`
          : `« ${item.label} » sera anonymisé définitivement ; ses historiques nécessaires seront conservés.`,
      confirmLabel: "Supprimer définitivement",
      onConfirm: async (pin) => {
        const res = await adminApi.bulkPurgeTrash([item], pin);
        if (!res.ok || !res.data) return notify("error", res.error || "Suppression définitive impossible.");
        if (res.data.failed.length) return notify("error", res.data.failed[0].error);
        notify("success", item.entityType === "USER" ? "Compte anonymisé définitivement." : "Formation purgée.");
        await reload();
      },
    });

  const bulkPurge = (rows: AdminTrashItemDTO[], clear: () => void) => {
    const allowed = rows.filter(peutPurger);
    const blocked = rows.filter((item) => !peutPurger(item));
    if (allowed.length === 0) {
      notify(
        "error",
        "Aucun élément sélectionné ne peut être purgé définitivement. Les produits, partenaires, prospects et devis restent conservés.",
      );
      return;
    }
    confirmWithPin({
      title: `Supprimer définitivement ${allowed.length} élément${allowed.length > 1 ? "s" : ""} ?`,
      message: blocked.length
        ? `${blocked.length} élément${blocked.length > 1 ? "s" : ""} restera${blocked.length > 1 ? "ont" : ""} en corbeille pour préserver son historique.`
        : "Les comptes seront anonymisés avec conservation des historiques nécessaires.",
      confirmLabel: "Supprimer définitivement",
      onConfirm: async (pin) => {
        const res = await adminApi.bulkPurgeTrash(allowed, pin);
        if (!res.ok || !res.data) return notify("error", res.error || "Suppression définitive impossible.");
        if (res.data.failed.length) {
          notify(
            "error",
            `${res.data.succeeded.length} supprimé(s), ${res.data.failed.length} échec(s) : ${res.data.failed[0].error}`,
          );
        } else {
          notify("success", `${res.data.succeeded.length} élément(s) supprimé(s) définitivement.`);
        }
        clear();
        await reload();
      },
    });
  };

  return { peutPurger, purge, bulkPurge };
}
