/**
 * Ossature unique des écrans de paramètres : liste des sections à gauche (onglets
 * défilants sur mobile), en-tête de section, contenu, barre « Enregistrer » collante.
 */
import React, { useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";
import { Button, Chips, cardClass } from "@/shared/ui";
import type { SectionDef } from "./types";

export interface NavGroup {
  label: string;
  sections: SectionDef[];
}

export interface SaveFeedback {
  tone: "success" | "error" | "info";
  text: string;
}

/* ---------------- Barre d'enregistrement ---------------- */
export const SaveBar: React.FC<{
  dirty: boolean;
  saving?: boolean;
  feedback?: SaveFeedback | null;
  onSave: () => void;
  onDiscard?: () => void;
  saveLabel?: string;
  /** Texte quand rien n'est en attente */
  idleText?: string;
  className?: string;
}> = ({
  dirty,
  saving,
  feedback,
  onSave,
  onDiscard,
  saveLabel = "Enregistrer",
  idleText = "Aucune modification en attente.",
  className = "",
}) => {
  const status = feedback ?? (dirty ? { tone: "info" as const, text: "Modifications non enregistrées." } : null);
  return (
    <div
      className={`${cardClass} flex flex-col gap-3 px-4 py-3 shadow-raised sm:flex-row sm:items-center sm:justify-between sm:px-5 ${className}`}
    >
      <p role="status" aria-live="polite" className="flex min-w-0 items-center gap-2 text-[13.5px]">
        {status?.tone === "success" && (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-success-500" aria-hidden="true" />
        )}
        {status?.tone === "error" && <AlertCircle className="h-4 w-4 shrink-0 text-danger-500" aria-hidden="true" />}
        {status?.tone === "info" && (
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-gold-500" aria-hidden="true" />
        )}
        <span
          className={
            status?.tone === "error"
              ? "font-semibold text-danger-500"
              : status
                ? "font-semibold text-navy-900"
                : "text-ink-600"
          }
        >
          {status?.text ?? idleText}
        </span>
      </p>
      <div className="flex shrink-0 gap-2">
        {onDiscard && (
          <Button variant="ghost" onClick={onDiscard} disabled={!dirty || saving} className="flex-1 sm:flex-none">
            Annuler
          </Button>
        )}
        <Button
          onClick={onSave}
          loading={saving}
          disabled={!dirty}
          icon={<Save className="h-4 w-4" />}
          className="flex-1 sm:flex-none"
        >
          {saveLabel}
        </Button>
      </div>
    </div>
  );
};

/* ---------------- Ossature ---------------- */
interface ShellProps {
  title: string;
  description: React.ReactNode;
  /** Boutons secondaires de l'en-tête (export, import…) */
  actions?: React.ReactNode;
  /** Bandeau sous l'en-tête (info, erreur d'import…) */
  notice?: React.ReactNode;
  groups: NavGroup[];
  activeId: string;
  onSelect: (id: string) => void;
  /** Sections contenant des modifications non enregistrées */
  dirtyIds?: Set<string>;
  /** Badge à droite du titre de la section active */
  sectionBadge?: React.ReactNode;
  saveBar: React.ReactNode;
  children: React.ReactNode;
}

export const SettingsShell: React.FC<ShellProps> = ({
  title,
  description,
  actions,
  notice,
  groups,
  activeId,
  onSelect,
  dirtyIds,
  sectionBadge,
  saveBar,
  children,
}) => {
  const all = groups.flatMap((g) => g.sections);
  const active = all.find((s) => s.id === activeId) ?? all[0];
  const Icon = active.icon;
  const chipsRef = useRef<HTMLDivElement>(null);
  // Mobile : garde l'onglet actif visible dans la rangée défilante
  useEffect(() => {
    const el = chipsRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && chipsRef.current?.offsetParent) el.scrollIntoView({ inline: "center", block: "nearest" });
  }, [active.id]);
  const dot = (id: string) =>
    dirtyIds?.has(id) ? (
      <span className="h-2 w-2 shrink-0 rounded-full bg-gold-500" aria-label="modifié" role="img" />
    ) : null;

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[24px] font-extrabold tracking-[-0.01em] text-navy-900 sm:text-[28px]">
            {title}
          </h1>
          <div className="mt-1 text-[14px] text-ink-600">{description}</div>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </header>

      {notice}

      {/* Mobile / tablette : sections en onglets défilants */}
      <div ref={chipsRef} className="lg:hidden">
        <Chips
          items={all.map((s) => ({ id: s.id, label: s.label, icon: dot(s.id) ?? undefined }))}
          value={active.id}
          onChange={onSelect}
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <nav
          aria-label="Sections de la configuration"
          className={`${cardClass} hidden p-3 lg:sticky lg:top-24 lg:block`}
        >
          {groups.map((g) => (
            <div key={g.label} className="mb-3 last:mb-0">
              <p className="px-3 pb-1 pt-2 text-[11.5px] font-bold uppercase tracking-[0.08em] text-ink-500">
                {g.label}
              </p>
              <ul className="space-y-0.5">
                {g.sections.map((s) => {
                  const SIcon = s.icon;
                  const on = s.id === active.id;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        aria-current={on ? "page" : undefined}
                        onClick={() => onSelect(s.id)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors ${
                          on
                            ? "bg-navy-900 font-semibold text-on-strong"
                            : "text-ink-700 hover:bg-ink-50 hover:text-navy-900"
                        }`}
                      >
                        <SIcon
                          className={`h-4 w-4 shrink-0 ${on ? "text-gold-400" : "text-navy-700"}`}
                          aria-hidden="true"
                        />
                        <span className="flex-1 truncate">{s.label}</span>
                        {dot(s.id)}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="min-w-0 space-y-4">
          <section aria-labelledby="settings-section-title" className={`${cardClass} p-5 sm:p-7`}>
            <div className="flex items-start gap-3.5 border-b border-ink-100 pb-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="settings-section-title" className="text-[19px] font-extrabold text-navy-900">
                    {active.label}
                  </h2>
                  {sectionBadge}
                </div>
                <p className="mt-0.5 text-[13.5px] text-ink-600">{active.description}</p>
              </div>
            </div>
            {children}
          </section>
          <div className="sticky bottom-4 z-20">{saveBar}</div>
        </div>
      </div>
    </div>
  );
};
