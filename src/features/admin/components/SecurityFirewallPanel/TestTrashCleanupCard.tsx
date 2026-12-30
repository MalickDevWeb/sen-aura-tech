import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { adminApi } from "@/services/api/endpoints/admin";
import type { AdminTrashItemDTO } from "@/services/api/contract/domains/admin";
import { Button, Card, CardHeader, useNotice } from "@/shared/ui";
import { useAdminConfirm } from "../../hooks/useAdminFeedback";

const CLEANABLE_TYPES = new Set(["COURSE", "PRODUCT", "AMBASSADOR", "PROSPECT", "PARTNER"]);

export const TestTrashCleanupCard: React.FC = () => {
  const [items, setItems] = useState<AdminTrashItemDTO[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState(false);
  const { notify, noticeEl } = useNotice();
  const { confirm, confirmDialog } = useAdminConfirm();

  const load = async () => {
    setLoading(true);
    const response = await adminApi.listTrash();
    if (response.ok && response.data) {
      setItems(response.data.items.filter((item) => CLEANABLE_TYPES.has(item.entityType)));
    } else {
      notify("error", response.error || "Impossible de charger la corbeille.");
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const selectedItems = useMemo(
    () => items.filter((item) => selected.has(`${item.entityType}:${item.id}`)),
    [items, selected],
  );

  const toggle = (item: AdminTrashItemDTO) => {
    const key = `${item.entityType}:${item.id}`;
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const clean = () =>
    confirm({
      title: "Nettoyer définitivement les données de test",
      message:
        "Cette action supprime les éléments sélectionnés dans la base de test autorisée. Elle est irréversible et doit rester désactivée en production.",
      confirmLabel: "Supprimer les données de test",
      danger: true,
      onConfirm: async () => {
        setCleaning(true);
        const response = await adminApi.testCleanup(selectedItems);
        setCleaning(false);
        if (!response.ok || !response.data) {
          notify("error", response.error || "Nettoyage test impossible.");
          return;
        }
        if (response.data.failed.length) {
          notify("error", `${response.data.succeeded.length} supprimé(s), ${response.data.failed.length} échec(s).`);
        } else {
          notify("success", `${response.data.succeeded.length} élément(s) de test supprimé(s).`);
        }
        setSelected(new Set());
        await load();
      },
    });

  return (
    <>
      {noticeEl}
      <Card padding="lg">
        <CardHeader title="Nettoyage test de la corbeille" />
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-danger-500/30 bg-danger-500/10 p-3 text-[13px] text-navy-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Disponible uniquement avec les variables serveur de test explicitement configurées. Les médias Cloudinary
            associés sont supprimés avec les éléments sélectionnés.
          </p>
        </div>
        {loading ? (
          <p className="text-[13px] text-ink-600">Chargement…</p>
        ) : items.length === 0 ? (
          <p className="text-[13px] text-ink-600">Aucun élément testable dans la corbeille.</p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <label
                key={`${item.entityType}:${item.id}`}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-ink-200 p-3 text-[13.5px]"
              >
                <input
                  type="checkbox"
                  checked={selected.has(`${item.entityType}:${item.id}`)}
                  onChange={() => toggle(item)}
                />
                <span className="flex-1 font-semibold text-navy-900">{item.label}</span>
                <span className="text-ink-500">{item.entityType}</span>
              </label>
            ))}
          </div>
        )}
        <Button
          className="mt-4"
          variant="danger"
          icon={<Trash2 className="h-4 w-4" />}
          disabled={!selectedItems.length || cleaning}
          loading={cleaning}
          onClick={clean}
        >
          Supprimer définitivement la sélection test
        </Button>
      </Card>
      {confirmDialog}
    </>
  );
};
