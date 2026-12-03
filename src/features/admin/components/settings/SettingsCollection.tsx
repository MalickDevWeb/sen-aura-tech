/**
 * Éditeur générique d'une liste d'éléments de la config (membres, solutions, produits…) :
 * cartes avec actions rapides + fenêtre d'édition construite à partir du schéma.
 */
import React, { useState } from "react";
import { ArrowDown, ArrowUp, Copy, ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge, Button, ConfirmDialog, Dialog, EmptyState } from "@/shared/ui";
import { getAt, setAt } from "./configPath";
import { FieldGrid } from "./SettingsFields";
import type { CollectionDef, FieldValue } from "./types";
import { fieldError } from "./validation";

interface Props {
  def: CollectionDef;
  items: FieldValue[];
  onChange: (items: FieldValue[]) => void;
}

const isOn = (item: FieldValue, key: string, defaultOn?: boolean) =>
  defaultOn ? item?.[key] !== false : !!item?.[key];

export const SettingsCollection: React.FC<Props> = ({ def, items, onChange }) => {
  const list = Array.isArray(items) ? items : [];
  const [editing, setEditing] = useState<{ index: number | null; item: FieldValue } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<number | null>(null);

  const commit = (next: FieldValue[]) => onChange(def.normalize ? def.normalize(next) : next);

  const openNew = () => {
    setError(null);
    setEditing({ index: null, item: def.newItem(list) });
  };
  const openEdit = (index: number) => {
    setError(null);
    setEditing({ index, item: def.prepare ? def.prepare(list[index]) : { ...list[index] } });
  };

  const submit = () => {
    if (!editing) return;
    const missing = def.fields.filter((f) => f.required && !String(getAt(editing.item, f.path) ?? "").trim());
    if (missing.length) {
      setError(`Champ obligatoire : ${missing.map((f) => f.label).join(", ")}.`);
      return;
    }
    const invalid = def.fields
      .map((f) => ({ f, err: fieldError(f, getAt(editing.item, f.path)) }))
      .filter((x) => x.err);
    if (invalid.length) {
      setError(`À corriger : ${invalid.map((x) => `${x.f.label} (${x.err})`).join(" ; ")}`);
      document.querySelector<HTMLElement>(`[name="${CSS.escape(invalid[0].f.path)}"]`)?.focus();
      return;
    }
    const next = [...list];
    if (editing.index === null) next.push(editing.item);
    else next[editing.index] = editing.item;
    commit(next);
    setEditing(null);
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
          {list.map((item, index) => {
            const s = def.summary(item);
            const muted = def.flags?.some((f) => f.defaultOn && !isOn(item, f.key, f.defaultOn));
            return (
              <li key={item?.id ?? index} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
                <div className={`flex min-w-0 flex-1 items-center gap-3 ${muted ? "opacity-60" : ""}`}>
                  <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink-100 bg-ink-50 text-ink-400">
                    {s.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                    ) : (
                      <ImageIcon className="h-5 w-5" aria-hidden="true" />
                    )}
                    {s.prefix && (
                      <span className="absolute bottom-0 left-0 rounded-tr-lg bg-navy-900 px-1.5 text-[11px] font-bold text-on-strong">
                        {s.prefix}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-navy-900">
                      {s.title || "Sans titre"}
                    </span>
                    {s.subtitle && <span className="block truncate text-[12.5px] text-ink-600">{s.subtitle}</span>}
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      {s.meta && <Badge tone="info">{s.meta}</Badge>}
                      {def.flags?.map((f) => {
                        const on = isOn(item, f.key, f.defaultOn);
                        if (f.showWhenOn ? !on : on) return null;
                        return (
                          <Badge key={f.key} tone={on ? "gold" : "neutral"}>
                            {on ? f.onLabel : f.offLabel}
                          </Badge>
                        );
                      })}
                    </span>
                  </span>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1 sm:justify-end">
                  {def.reorder && (
                    <>
                      <IconAction
                        label="Monter"
                        onClick={() => move(index, -1)}
                        disabled={index === 0}
                        icon={<ArrowUp className="h-4 w-4" />}
                      />
                      <IconAction
                        label="Descendre"
                        onClick={() => move(index, 1)}
                        disabled={index === list.length - 1}
                        icon={<ArrowDown className="h-4 w-4" />}
                      />
                    </>
                  )}
                  {def.flags?.map((f) => {
                    const on = isOn(item, f.key, f.defaultOn);
                    const Icon = f.icon;
                    return (
                      <IconAction
                        key={f.key}
                        label={f.onLabel}
                        pressed={on}
                        onClick={() => toggleFlag(index, f.key, f.defaultOn)}
                        icon={<Icon className="h-4 w-4" />}
                      />
                    );
                  })}
                  {def.duplicate && (
                    <IconAction
                      label="Dupliquer"
                      onClick={() => commit([...list, def.duplicate!(item, list)])}
                      icon={<Copy className="h-4 w-4" />}
                    />
                  )}
                  <IconAction label="Modifier" onClick={() => openEdit(index)} icon={<Pencil className="h-4 w-4" />} />
                  <IconAction
                    label="Supprimer"
                    danger
                    onClick={() => setToDelete(index)}
                    icon={<Trash2 className="h-4 w-4" />}
                  />
                </div>
              </li>
            );
          })}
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
            <FieldGrid
              fields={def.fields}
              read={(f) => getAt(editing.item, f.path)}
              write={(f, v) => setEditing((cur) => (cur ? { ...cur, item: setAt(cur.item, f.path, v) } : cur))}
            />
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

const IconAction: React.FC<{
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  danger?: boolean;
}> = ({ label, icon, onClick, disabled, pressed, danger }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={pressed}
    onClick={onClick}
    disabled={disabled}
    className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-30 ${
      pressed === true
        ? "bg-gold-100 text-gold-700 hover:bg-gold-200"
        : danger
          ? "text-ink-500 hover:bg-danger-500/10 hover:text-danger-500"
          : "text-ink-500 hover:bg-ink-100 hover:text-navy-900"
    }`}
  >
    {icon}
  </button>
);
