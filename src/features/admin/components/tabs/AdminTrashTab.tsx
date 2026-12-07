import React, { createElement, useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import type { AdminTrashItemDTO } from "@/services/api/contract/domains/admin";
import { adminApi } from "@/services/api/endpoints/admin";
import { Button, Card, CardHeader, EmptyState, useNotice } from "@/shared/ui";
import { useAdminConfirm } from "../../hooks/useAdminFeedback";

const ENTITY_LABEL: Record<AdminTrashItemDTO["entityType"], string> = {
  USER: "Compte",
  PARTNER: "Partenaire",
  PROSPECT: "Prospect ambassadeur",
  AMBASSADOR: "Candidature ambassadeur",
  PRODUCT: "Produit",
  COURSE: "Formation",
  QUOTE: "Devis",
};

export const AdminTrashTab: React.FC = () => {
  const [items, setItems] = useState<AdminTrashItemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const pinRef = useRef("");
  const { notify, noticeEl } = useNotice();
  const { confirm, confirmDialog } = useAdminConfirm();
  const reload = useCallback(async () => {
    setLoading(true);
    const res = await adminApi.listTrash();
    if (res.ok && res.data?.items) setItems(res.data.items);
    else notify("error", res.error || "Corbeille indisponible.");
    setLoading(false);
  }, [notify]);
  useEffect(() => {
    void reload();
  }, [reload]);

  const restore = (item: AdminTrashItemDTO) =>
    confirm({
      title: "Restaurer cet élément ?",
      message: `${item.label} sera replacé dans son espace d'origine.`,
      confirmLabel: "Restaurer",
      onConfirm: async () => {
        const res = await adminApi.restoreTrash(item);
        if (!res.ok) return notify("error", res.error || "Restauration impossible.");
        notify("success", "Élément restauré.");
        await reload();
      },
    });

  const purge = (item: AdminTrashItemDTO) => {
    pinRef.current = "";
    return confirm({
      title: "Suppression définitive",
      message: `${item.label} sera supprimé définitivement et ne pourra plus être restauré.`,
      content: createElement(
        "div",
        { className: "space-y-2" },
        createElement(
          "label",
          { htmlFor: "admin-trash-pin", className: "block text-sm font-semibold" },
          "PIN de confirmation (4 chiffres)",
        ),
        createElement("input", {
          id: "admin-trash-pin",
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
      confirmLabel: "Supprimer définitivement",
      onConfirm: async () => {
        const currentPin = pinRef.current;
        if (!/^\d{4}$/.test(currentPin)) return notify("error", "Saisissez le code PIN administrateur (4 chiffres).");
        const res = await adminApi.purgeTrash(item, currentPin);
        pinRef.current = "";
        if (!res.ok) return notify("error", res.error || "Suppression définitive impossible.");
        notify("success", "Élément supprimé définitivement.");
        await reload();
      },
    });
  };

  return (
    <div className="space-y-5">
      {noticeEl}
      <Card padding="lg">
        <CardHeader
          title={`Corbeille (${items.length})`}
          action={
            <Button variant="outline" size="sm" onClick={() => void reload()}>
              Actualiser
            </Button>
          }
        />
        <p className="mb-4 text-sm text-ink-600">
          Les éléments supprimés peuvent être restaurés. La suppression définitive avec PIN est actuellement disponible
          uniquement pour les comptes.
        </p>
        {items.length === 0 && !loading ? (
          <EmptyState
            icon={<Trash2 className="h-5 w-5" />}
            title="Corbeille vide"
            text="Les éléments supprimés apparaîtront ici."
          />
        ) : (
          <ul className="divide-y divide-ink-100">
            {items.map((item) => (
              <li key={`${item.entityType}:${item.id}`} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-navy-900">{item.label}</p>
                  <p className="text-sm text-ink-600">
                    {ENTITY_LABEL[item.entityType] ?? item.entityType} ·{" "}
                    {new Date(item.deletedAt).toLocaleString("fr-FR")}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<RotateCcw className="h-4 w-4" />}
                    onClick={() => restore(item)}
                  >
                    Restaurer
                  </Button>
                  {item.entityType === "USER" && (
                    <Button size="sm" variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => purge(item)}>
                      Supprimer définitivement
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {confirmDialog}
    </div>
  );
};
