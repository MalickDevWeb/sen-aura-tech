/**
 * Blocs communs aux formulaires métier affichés dans les fenêtres (devis, CV,
 * assistant IA, documents officiels) : message d'état, récapitulatif,
 * confirmation de succès, indicateur d'étapes et sélection de fichier.
 * Ils s'utilisent DANS un Dialog/Drawer — jamais comme fenêtre autonome.
 */
import React from "react";
import { AlertCircle, CheckCircle2, FileText, Info, Upload, X } from "lucide-react";
import { Field } from "@/shared/ui";

/* ---------------- FormNotice ---------------- */
type NoticeTone = "error" | "info" | "success" | "warning";

const NOTICE_TONE: Record<NoticeTone, string> = {
  error: "border-danger-500/25 bg-danger-500/10 text-danger-500",
  info: "border-navy-100 bg-navy-50 text-navy-900",
  success: "border-success-500/25 bg-success-500/10 text-success-500",
  warning: "border-gold-200 bg-gold-50 text-gold-800",
};

/** Message d'état sous un formulaire. Les erreurs sont annoncées (role="alert"). */
export const FormNotice: React.FC<{ tone?: NoticeTone; className?: string; children: React.ReactNode }> = ({
  tone = "info",
  className = "",
  children,
}) => {
  const Icon = tone === "error" || tone === "warning" ? AlertCircle : tone === "success" ? CheckCircle2 : Info;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[13.5px] leading-relaxed ${NOTICE_TONE[tone]} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
};

/* ---------------- SummaryList ---------------- */
export interface SummaryRow {
  label: React.ReactNode;
  value: React.ReactNode;
}

/** Récapitulatif libellé / valeur (étape de vérification, reçu). */
export const SummaryList: React.FC<{ rows: SummaryRow[]; className?: string }> = ({ rows, className = "" }) => (
  <dl className={`divide-y divide-ink-100 rounded-2xl border border-ink-100 bg-ink-50 px-4 ${className}`}>
    {rows.map((r, i) => (
      <div key={i} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <dt className="shrink-0 text-[13px] text-ink-600">{r.label}</dt>
        <dd className="min-w-0 break-words text-[14px] font-semibold text-navy-900 sm:text-right">{r.value}</dd>
      </div>
    ))}
  </dl>
);

/* ---------------- SuccessPanel ---------------- */
/** Confirmation d'une action réussie (pastille ✓ + titre + texte). */
export const SuccessPanel: React.FC<{
  title: React.ReactNode;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}> = ({ title, children, icon, className = "" }) => (
  <div role="status" className={`text-center ${className}`}>
    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-500/10 text-success-500">
      {icon ?? <CheckCircle2 className="h-7 w-7" aria-hidden="true" />}
    </span>
    <h3 className="mt-4 text-[19px] font-extrabold text-navy-900">{title}</h3>
    {children && <div className="mx-auto mt-1.5 max-w-md text-[14px] leading-relaxed text-ink-600">{children}</div>}
  </div>
);

/* ---------------- StepIndicator ---------------- */
/** Progression d'un formulaire en plusieurs étapes. */
export const StepIndicator: React.FC<{ steps: string[]; current: number; className?: string }> = ({
  steps,
  current,
  className = "",
}) => (
  <ol className={`flex items-center gap-2 ${className}`} aria-label="Étapes du formulaire">
    {steps.map((label, i) => {
      const done = i < current;
      const active = i === current;
      return (
        <li key={label} className="flex min-w-0 flex-1 items-center gap-2" aria-current={active ? "step" : undefined}>
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12.5px] font-bold ${
              active ? "bg-navy-900 text-on-strong" : done ? "bg-gold-500 text-navy-950" : "bg-ink-100 text-ink-500"
            }`}
          >
            {done ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : i + 1}
          </span>
          <span
            className={`hidden truncate text-[13px] sm:block ${active ? "font-semibold text-navy-900" : "text-ink-500"}`}
          >
            {label}
          </span>
          <span className="sr-only">{done ? "(terminée)" : active ? "(en cours)" : ""}</span>
          {i < steps.length - 1 && (
            <span className={`h-px flex-1 ${done ? "bg-gold-500" : "bg-ink-200"}`} aria-hidden="true" />
          )}
        </li>
      );
    })}
  </ol>
);

/* ---------------- FileField ---------------- */
interface FileFieldProps {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  required?: boolean;
  accept?: string;
  file: File | null;
  onChange: (file: File | null) => void;
  /** Texte de la zone quand aucun fichier n'est choisi */
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

/** Sélection d'un fichier unique avec libellé, aide et bouton « retirer ». */
export const FileField: React.FC<FileFieldProps> = ({
  label,
  hint,
  error,
  required,
  accept,
  file,
  onChange,
  placeholder = "Choisir un fichier",
  disabled,
  className = "",
}) => (
  <Field label={label} hint={hint} error={error} required={required} className={className}>
    {(id, d) =>
      file ? (
        <div className="flex h-12 items-center gap-3 rounded-xl border border-ink-200 bg-ink-50 px-3">
          <FileText className="h-5 w-5 shrink-0 text-navy-700" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-navy-900">{file.name}</span>
          <span className="shrink-0 text-[12px] text-ink-500">{(file.size / 1024 / 1024).toFixed(1)} Mo</span>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={`Retirer ${file.name}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-500 hover:bg-ink-100 hover:text-danger-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className={`flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-3 text-[14px] font-medium transition-colors focus-within:border-navy-900 ${
            error
              ? "border-danger-500 text-danger-500"
              : "border-ink-300 text-ink-600 hover:border-navy-900 hover:text-navy-900"
          } ${disabled ? "pointer-events-none opacity-50" : ""}`}
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          {placeholder}
          <input
            id={id}
            type="file"
            accept={accept}
            disabled={disabled}
            required={required}
            aria-describedby={d}
            aria-invalid={!!error || undefined}
            className="sr-only"
            onChange={(e) => {
              onChange(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
        </label>
      )
    }
  </Field>
);
