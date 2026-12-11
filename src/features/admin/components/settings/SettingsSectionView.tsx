/**
 * Rendu d'une section décrite par le schéma : onglets éventuels, groupes de champs,
 * interrupteur d'en-tête, mentions « non affiché », collections d'éléments.
 */
import React, { useEffect, useState } from "react";
import { Info } from "lucide-react";
import { Badge, Tabs } from "@/shared/ui";
import type { SystemConfig } from "@/config/system-config";
import { getAt, setAt } from "./configPath";
import { FieldGrid, Switch } from "./SettingsFields";
import { SettingsCollection } from "./SettingsCollection";
import { SettingsLinks } from "./SettingsFields/CustomizeButton";
import type { FieldDef, FieldValue, GroupDef, SectionDef } from "./types";

interface Props {
  section: SectionDef;
  config: SystemConfig;
  onChange: (next: SystemConfig) => void;
  /** Onglet ouvert au départ (bouton « Personnaliser » d'un service) */
  initialTab?: string;
}

export const SettingsSectionView: React.FC<Props> = ({ section, config, onChange, initialTab }) => {
  const firstTab = section.tabs?.find((t) => t.id === initialTab)?.id ?? section.tabs?.[0]?.id ?? "";
  const [tab, setTab] = useState(firstTab);
  useEffect(() => setTab(firstTab), [section, firstTab]);

  const read = (def: FieldDef) => getAt(config, def.path);
  const write = (def: FieldDef, value: FieldValue) =>
    onChange(def.apply ? def.apply(config, value) : setAt(config, def.path, value));

  const groups = section.tabs ? (section.tabs.find((t) => t.id === tab)?.groups ?? []) : (section.groups ?? []);

  return (
    <div>
      {section.tabs && (
        <Tabs
          className="mb-2"
          items={section.tabs.map((t) => ({ id: t.id, label: t.label }))}
          value={tab}
          onChange={setTab}
        />
      )}
      <div className="divide-y divide-ink-100">
        {groups.map((g) => (
          <SettingsGroup key={g.title} group={g} config={config} read={read} write={write} onChange={onChange} />
        ))}
      </div>
    </div>
  );
};

const SettingsGroup: React.FC<{
  group: GroupDef;
  config: SystemConfig;
  read: (def: FieldDef) => FieldValue;
  write: (def: FieldDef, v: FieldValue) => void;
  onChange: (next: SystemConfig) => void;
}> = ({ group, config, read, write, onChange }) => {
  const headId = React.useId();
  return (
    <section aria-labelledby={headId} className="py-6 first:pt-4 last:pb-0">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id={headId} className="text-[15.5px] font-bold text-navy-900">
              {group.title}
            </h3>
            {group.note && <Badge tone="neutral">{group.note.badge}</Badge>}
          </div>
          {group.description && <p className="mt-0.5 text-[13px] text-ink-600">{group.description}</p>}
        </div>
        {group.toggle && (
          <label className="flex items-center gap-3 text-[13px] font-semibold text-navy-900">
            <span>{group.toggle.label}</span>
            <Switch
              label={group.toggle.label}
              checked={!!read(group.toggle)}
              onChange={(v) => write(group.toggle!, v)}
            />
          </label>
        )}
      </div>

      {group.note?.text && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-ink-50 px-4 py-3 text-[13px] text-ink-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
          {group.note.text}
        </p>
      )}

      {group.fields && group.fields.length > 0 && <FieldGrid fields={group.fields} read={read} write={write} />}

      {group.links && <SettingsLinks links={group.links} />}

      {group.collection && (
        <div className={group.fields?.length ? "mt-5" : ""}>
          <SettingsCollection
            def={group.collection}
            config={config}
            items={getAt(config, group.collection.path)}
            onChange={(items) => onChange(setAt(config, group.collection!.path, items))}
          />
        </div>
      )}
    </section>
  );
};
