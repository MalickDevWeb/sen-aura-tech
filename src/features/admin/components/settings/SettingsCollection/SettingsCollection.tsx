/**
 * Éditeur générique d'une liste d'éléments de la config (membres, solutions, produits…) :
 * cartes avec actions rapides + fenêtre d'édition construite à partir du schéma.
 */
import React, { useState } from "react";
import { ImageIcon, Plus } from "lucide-react";
import { Button, ConfirmDialog, Dialog, EmptyState } from "@/shared/ui";
import { getAt, setAt } from "../configPath";
import { FieldGrid } from "../SettingsFields";
import type { SystemConfig } from "@/config/system-config";
import type { CollectionDef, FieldValue } from "../types";
import { fieldError } from "../validation";
import { CollectionItem } from "./CollectionItem";
import { isOn } from "./helpers";
import type { AcademyCourseSelection } from "../SettingsFields/AcademyCoursePicker";

interface Props {
  def: CollectionDef;
  config: SystemConfig;
  items: FieldValue[];
  onChange: (items: FieldValue[]) => void;
}
export const SettingsCollection: React.FC<Props> = ({ def, config, items, onChange }) => {
  const list = Array.isArray(items) ? items : [];
  const fields = def.fieldsFor?.(config) ?? def.fields;
  const [editing, setEditing] = useState<{ index: number | null; item: FieldValue } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<number | null>(null);

  const commit = (next: FieldValue[]) => onChange(def.normalize ? def.normalize(next) : next);

  const openNew = () => {
    setError(null);
    setEditing({ index: null, item: def.newItemFor?.(list, config) ?? def.newItem(list) });
  };
  const openEdit = (index: number) => {
    setError(null);
    setEditing({ index, item: def.prepare ? def.prepare(list[index]) : { ...list[index] } });
  };

  const submit = () => {
    if (!editing) return;
    const item = def.prepareSave ? def.prepareSave(editing.item, list) : editing.item;
    const missing = fields.filter((f) => f.required && !String(getAt(item, f.path) ?? "").trim());
    if (missing.length) {
      setError(`Champ obligatoire : ${missing.map((f) => f.label).join(", ")}.`);
      return;
    }
    const invalid = fields.map((f) => ({ f, err: fieldError(f, getAt(item, f.path)) })).filter((x) => x.err);
    if (invalid.length) {
      setError(`À corriger : ${invalid.map((x) => `${x.f.label} (${x.err})`).join(" ; ")}`);
      document.querySelector<HTMLElement>(`[name="${CSS.escape(invalid[0].f.path)}"]`)?.focus();
      return;
    }
    const next = [...list];
    if (editing.index === null) next.push(item);
    else next[editing.index] = item;
    commit(next);
    setEditing(null);
  };

  const writeField = (field: (typeof fields)[number], value: FieldValue) => {
    setEditing((current) => {
      if (!current) return current;
      if (field.kind === "academy-course") {
        const selection = isAcademyCourseSelection(value) ? value : null;
        return {
          ...current,
          item: setAt(setAt(current.item, field.path, selection?.id ?? ""), field.titlePath, selection?.title ?? ""),
        };
      }
      return { ...current, item: setAt(current.item, field.path, value) };
    });
  };

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    [next[index], next[target]] = [next[target], next[index]];
    commit(next);
  };

  const toggleFlag = (index: number, key: string, defaultOn?: boolean) => {
    const next = [...list];
    next[index] = { ...next[index], [key]: !isOn(next[index], key, defaultOn) };
    commit(next);
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-ink-600">
          {list.length} {def.itemName}
          {list.length > 1 ? "s" : ""}
        </p>
        <Button variant="soft" size="sm" icon={<Plus className="h-4 w-4" />} onClick={openNew}>
          {def.addLabel}
        </Button>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<ImageIcon className="h-5 w-5" />} title={def.empty.title} text={def.empty.text} />
      ) : (
        <ul className="divide-y divide-ink-100 rounded-2xl border border-ink-100">
          {list.map((item, index) => (
            <CollectionItem
              key={item?.id ?? index}
              def={def}
              item={item}
              index={index}
              count={list.length}
              onMove={move}
              onToggleFlag={toggleFlag}
              onDuplicate={() => commit([...list, def.duplicate!(item, list)])}
              onEdit={openEdit}
              onDelete={setToDelete}
            />
          ))}
        </ul>
      )}

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        size={def.dialogSize ?? "lg"}
        title={
          editing?.index === null
            ? def.addLabel
            : `Modifier — ${editing ? def.summary(editing.item).title || def.itemName : ""}`
        }
        description="Les changements seront appliqués au site après « Enregistrer »."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button onClick={submit}>{editing?.index === null ? "Ajouter" : "Valider"}</Button>
          </>
        }
      >
        {editing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <FieldGrid fields={fields} read={(f) => getAt(editing.item, f.path)} write={writeField} />
            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl bg-danger-500/10 px-4 py-3 text-[13px] font-medium text-danger-500"
              >
                {error}
              </p>
            )}
          </form>
        )}
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete !== null) commit(list.filter((_, i) => i !== toDelete));
          setToDelete(null);
        }}
        danger
        title={`Supprimer ce ${def.itemName} ?`}
        message={
          toDelete !== null
            ? `« ${def.summary(list[toDelete] ?? {}).title || "Sans titre"} » sera retiré de la liste.`
            : undefined
        }
        confirmLabel="Supprimer"
      />
    </div>
  );
};

function isAcademyCourseSelection(value: FieldValue): value is AcademyCourseSelection {
  return typeof value === "object" && value !== null && typeof value.id === "string" && typeof value.title === "string";
}
