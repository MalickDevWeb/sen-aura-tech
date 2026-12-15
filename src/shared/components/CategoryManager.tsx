import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { BusinessCategory, CategoryScope } from "@/config/system-config";
import { acceptServerSystemConfig, getActiveSystemConfig, useSystemConfig } from "@/config/system-config";
import { categoryApi } from "@/services/api/endpoints/config";
import { getSession } from "@/shared/shell";
import { Button, ConfirmDialog, Input, Select } from "@/shared/ui";

interface Props {
  scope: CategoryScope;
  onCreated?: (category: BusinessCategory) => void;
}

export const CategoryManager: React.FC<Props> = ({ scope, onCreated }) => {
  const config = useSystemConfig();
  const accountId = getSession().user.id;
  const [label, setLabel] = useState("");
  const [parentId, setParentId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<BusinessCategory | null>(null);
  const owned = config.categories[scope].filter((category) => category.createdByUserId === accountId);

  const add = async () => {
    const name = label.trim();
    if (name.length < 2) {
      setError("Le nom doit contenir au moins 2 caractères.");
      return;
    }
    setBusy(true);
    setError("");
    const result = await categoryApi.create(scope, name, parentId || undefined);
    setBusy(false);
    if (!result.ok || !result.data?.category) {
      setError(result.error || "La catégorie n'a pas pu être créée.");
      return;
    }
    const category = result.data.category;
    const current = getActiveSystemConfig();
    const items = current.categories[scope];
    if (!items.some((item) => item.id === category.id)) {
      acceptServerSystemConfig({
        ...current,
        categories: { ...current.categories, [scope]: [...items, category] },
      });
    }
    setLabel("");
    onCreated?.(category);
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    setError("");
    const result = await categoryApi.delete(scope, deleting.id);
    setBusy(false);
    if (!result.ok) {
      setError(result.error || "La catégorie n'a pas pu être supprimée.");
      return;
    }
    const current = getActiveSystemConfig();
    acceptServerSystemConfig({
      ...current,
      categories: {
        ...current.categories,
        [scope]: current.categories[scope].filter((item) => item.id !== deleting.id),
      },
    });
    setDeleting(null);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-2">
        <Select
          label="Catégorie parente"
          value={parentId}
          onChange={(event) => setParentId(event.target.value)}
          options={[
            { value: "", label: "Aucune — catégorie principale" },
            ...config.categories[scope]
              .filter((category) => !category.parentId)
              .map((category) => ({ value: category.id, label: category.label })),
          ]}
        />
        <Input
          label="Ajouter ma catégorie"
          value={label}
          maxLength={80}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Nom de la catégorie"
        />
        <Button type="button" size="sm" loading={busy} icon={<Plus className="h-4 w-4" />} onClick={() => void add()}>
          Ajouter
        </Button>
      </div>
      {owned.length > 0 && (
        <ul className="space-y-1">
          {owned.map((category) => (
            <li key={category.id} className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2 text-sm">
              <span>{category.label} · créée par vous</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Supprimer ${category.label}`}
                icon={<Trash2 className="h-4 w-4" />}
                onClick={() => setDeleting(category)}
              />
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger-500">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => void remove()}
        danger
        title="Supprimer cette catégorie ?"
        message={deleting ? `« ${deleting.label} » sera retirée de vos choix.` : undefined}
        confirmLabel="Supprimer"
      />
    </div>
  );
};
