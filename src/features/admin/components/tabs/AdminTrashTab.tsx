import React, { useCallback, useEffect, useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import type { AdminTrashItemDTO } from "@/services/api/contract/domains/admin";
import { adminApi } from "@/services/api/endpoints/admin";
import { Badge, Button, Card, CardHeader, DataTable, useNotice, type DataTableColumn } from "@/shared/ui";
import { useAdminConfirm } from "../../hooks/useAdminFeedback";
import { useBulkPinAction } from "../../hooks/useBulkPinAction";
import { ENTITY_LABEL } from "./adminTrashLabels";

export const AdminTrashTab: React.FC = () => {
  const [items, setItems] = useState<AdminTrashItemDTO[]>([]);
  const [purgeCoursesEnabled, setPurgeCoursesEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const { notify, noticeEl } = useNotice();
  const { confirm, confirmDialog } = useAdminConfirm();
  const confirmWithPin = useBulkPinAction(confirm, notify);

  const reload = useCallback(async () => {
    setLoading(true);
    const [res, settings] = await Promise.all([adminApi.listTrash(), adminApi.getSecuritySettings()]);
    if (res.ok && res.data?.items) setItems(res.data.items);
    else notify("error", res.error || "Corbeille indisponible.");
    if (settings.ok && settings.data?.settings) {
      setPurgeCoursesEnabled(settings.data.settings.purgeCoursesEnabled);
    } else {
      setPurgeCoursesEnabled(false);
      notify("error", settings.error || "Réglage de purge des formations indisponible ; purge désactivée.");
    }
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

  const peutPurger = (item: AdminTrashItemDTO) =>
    item.entityType === "USER"
      || item.entityType === "AMBASSADOR"
      || (item.entityType === "COURSE" && purgeCoursesEnabled);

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

  const bulkRestore = (rows: AdminTrashItemDTO[], clear: () => void) =>
    confirm({
      title: `Restaurer ${rows.length} élément${rows.length > 1 ? "s" : ""} ?`,
      message: "Les éléments sélectionnés seront replacés dans leur espace d'origine.",
      confirmLabel: "Restaurer la sélection",
      onConfirm: async () => {
        const res = await adminApi.bulkRestoreTrash(rows);
        if (!res.ok || !res.data) return notify("error", res.error || "Restauration impossible.");
        const { succeeded, failed } = res.data;
        if (failed.length > 0) {
          notify("error", `${succeeded.length} restauré(s), ${failed.length} échec(s) : ${failed[0].error}`);
        } else {
          notify("success", `${succeeded.length} élément(s) restauré(s).`);
        }
        clear();
        await reload();
      },
    });

  const bulkPurge = (rows: AdminTrashItemDTO[], clear: () => void) => {
    if (rows.some((item) => !peutPurger(item))) {
      notify("error", "Un ou plusieurs types de la sélection ne sont pas autorisés à la purge définitive.");
      return;
    }
    return confirmWithPin({
      title: `Supprimer définitivement ${rows.length} élément${rows.length > 1 ? "s" : ""} ?`,
      message:
        "Les comptes seront anonymisés avec conservation des historiques nécessaires. Les formations ne seront effacées que si aucun lien avec des inscriptions ou des devoirs n’existe.",
      confirmLabel: "Supprimer définitivement",
      onConfirm: async (pin) => {
        const res = await adminApi.bulkPurgeTrash(rows, pin);
        if (!res.ok || !res.data) return notify("error", res.error || "Suppression définitive impossible.");
        const { succeeded, failed } = res.data;
        if (failed.length > 0) {
          notify("error", `${succeeded.length} supprimé(s), ${failed.length} échec(s) : ${failed[0].error}`);
        } else {
          notify("success", `${succeeded.length} élément(s) supprimé(s) définitivement.`);
        }
        clear();
        await reload();
      },
    });
  };

  const columns: DataTableColumn<AdminTrashItemDTO>[] = [
    {
      key: "label",
      header: "Élément",
      primary: true,
      render: (item) => <span className="font-semibold text-navy-900">{item.label}</span>,
    },
    {
      key: "entityType",
      header: "Type",
      aside: true,
      render: (item) => <Badge tone="neutral">{ENTITY_LABEL[item.entityType] ?? item.entityType}</Badge>,
    },
    {
      key: "deletedAt",
      header: "Supprimé le",
      render: (item) => <span className="text-ink-600">{new Date(item.deletedAt).toLocaleString("fr-FR")}</span>,
    },
  ];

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
          Restaurez les éléments sélectionnés. Les comptes peuvent être anonymisés définitivement. La purge physique des
          formations est désactivée par défaut et n’est possible qu’après activation par un super-administrateur, si
          aucune inscription ni aucun devoir ne les référence.
        </p>
        <DataTable<AdminTrashItemDTO>
          label="Éléments en corbeille"
          frame="inset"
          rows={items}
          rowKey={(item) => `${item.entityType}:${item.id}`}
          loading={loading}
          columns={columns}
          pageSize={20}
          searchText={(item) => `${item.label} ${ENTITY_LABEL[item.entityType] ?? item.entityType}`}
          searchPlaceholder="Rechercher dans la corbeille…"
          filters={[
            { id: "ALL", label: "Tous" },
            { id: "USER", label: "Comptes", match: (i) => i.entityType === "USER" },
            { id: "PARTNER", label: "Partenaires", match: (i) => i.entityType === "PARTNER" },
            { id: "PRODUCT", label: "Produits", match: (i) => i.entityType === "PRODUCT" },
            { id: "COURSE", label: "Formations", match: (i) => i.entityType === "COURSE" },
            { id: "QUOTE", label: "Devis", match: (i) => i.entityType === "QUOTE" },
            {
              id: "AMB",
              label: "Ambassadeurs",
              match: (i) => i.entityType === "AMBASSADOR" || i.entityType === "PROSPECT",
            },
          ]}
          bulkActions={[
            { label: "Restaurer", icon: <RotateCcw className="h-4 w-4" />, onClick: bulkRestore },
            {
              label: "Supprimer définitivement",
              icon: <Trash2 className="h-4 w-4" />,
              tone: "danger",
              onClick: bulkPurge,
              disabled: (rows) => rows.some((item) => !peutPurger(item)),
            },
          ]}
          actions={[
            { label: "Restaurer", icon: <RotateCcw className="h-4 w-4" />, onClick: restore },
            {
              label: "Supprimer définitivement",
              icon: <Trash2 className="h-4 w-4" />,
              tone: "danger",
              hidden: (item) => !peutPurger(item),
              onClick: purge,
            },
          ]}
          empty={{
            icon: <Trash2 className="h-5 w-5" />,
            title: "Corbeille vide",
            text: "Les éléments supprimés apparaîtront ici.",
          }}
        />
      </Card>
      {confirmDialog}
    </div>
  );
};
