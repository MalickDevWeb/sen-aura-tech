/**
 * Briques propres aux espaces Vendeur et Formateur (une seule implémentation).
 * Tableaux, bandeaux, en-têtes et graphiques viennent de la bibliothèque partagée
 * (DataTable, Notice, Chart — src/shared/ui) et de TabHeader (shared/components/workspace) :
 *   - FormSection  : section numérotée d'un formulaire multi-sections
 *   - ToggleField  : interrupteur on/off avec libellés
 *   - TagListInput : liste d'étiquettes éditables (garanties, certifications…)
 *   - TrialNotice  : rappel de l'essai gratuit du profil pro
 *   - MediaThumb   : vignette photo/vidéo d'un produit ou d'une formation
 */
import React, { useId, useState } from "react";
import { ImageOff, Play, Plus, Sparkles, X } from "lucide-react";
import { Button, Card, inputClass } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";

/* ---------------- FormSection ---------------- */
export const FormSection: React.FC<{
  step?: number;
  title: React.ReactNode;
  description?: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
}> = ({ step, title, description, aside, children }) => (
  <Card as="section" padding="lg">
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        {step !== undefined && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[13px] font-bold text-on-strong">
            {step}
          </span>
        )}
        <div>
          <h3 className="text-[16px] font-bold text-navy-900">{title}</h3>
          {description && <p className="mt-0.5 text-[13px] text-ink-600">{description}</p>}
        </div>
      </div>
      {aside && <div className="shrink-0">{aside}</div>}
    </div>
    {children}
  </Card>
);

/* ---------------- ToggleField ---------------- */
export const ToggleField: React.FC<{
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  onText: string;
  offText: string;
}> = ({ label, checked, onChange, onText, offText }) => {
  const id = useId();
  return (
    <div>
      <span id={id} className="mb-1 block text-[13px] font-semibold text-navy-900">
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        onClick={() => onChange(!checked)}
        className="flex h-11 w-full items-center gap-3 rounded-xl border border-ink-200 bg-white px-4 text-left text-[14px] text-navy-900 hover:border-navy-900"
      >
        <span
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-success-500" : "bg-ink-200"}`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-card transition-all ${checked ? "left-[22px]" : "left-0.5"}`}
          />
        </span>
        <span className="truncate">{checked ? onText : offText}</span>
      </button>
    </div>
  );
};

/* ---------------- TagListInput ---------------- */
export const TagListInput: React.FC<{
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  icon?: React.ReactNode;
}> = ({ label, values, onChange, placeholder, icon }) => {
  const [draft, setDraft] = useState("");
  const id = useId();
  const add = () => {
    const v = draft.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setDraft("");
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[13px] font-semibold text-navy-900">
        {label}
      </label>
      {values.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {values.map((v) => (
            <li
              key={v}
              className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 py-1 pl-3 pr-1.5 text-[12.5px] font-semibold text-gold-800"
            >
              {icon}
              {v}
              <button
                type="button"
                onClick={() => onChange(values.filter((x) => x !== v))}
                aria-label={`Retirer ${v}`}
                className="rounded-full p-0.5 text-gold-700 hover:bg-gold-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          className={inputClass}
        />
        <Button variant="soft" size="md" icon={<Plus className="h-4 w-4" />} onClick={add} disabled={!draft.trim()}>
          Ajouter
        </Button>
      </div>
    </div>
  );
};

/* ---------------- TrialNotice ---------------- */
export const TrialNotice: React.FC<{ expiresAt?: string; spaceLabel: string; onSubscribe: () => void }> = ({
  expiresAt,
  spaceLabel,
  onSubscribe,
}) => (
  <div className="flex flex-col gap-3 rounded-2xl border border-gold-200 bg-gold-50 p-4 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
        <Sparkles className="h-5 w-5" />
      </span>
      <div>
        <p className="text-[14.5px] font-bold text-navy-900">Essai gratuit {spaceLabel} actif</p>
        <p className="text-[13px] text-ink-700">
          Toutes les fonctionnalités sont débloquées{formatDate(expiresAt) ? ` jusqu'au ${formatDate(expiresAt)}` : ""}.
        </p>
      </div>
    </div>
    <Button variant="primary" size="sm" onClick={onSubscribe} className="self-start sm:self-auto">
      Voir l'abonnement
    </Button>
  </div>
);

/* ---------------- MediaThumb ---------------- */
export const isVideoUrl = (url?: string, type?: string) =>
  type === "video" || /\.(mp4|webm|mov)(\?|$)/i.test(url || "") || (url || "").includes("/video/");

export const MediaThumb: React.FC<{
  url?: string;
  type?: string;
  alt: string;
  size?: number;
  onClick?: () => void;
}> = ({ url, type, alt, size = 48, onClick }) => {
  const video = isVideoUrl(url, type);
  const inner = !url ? (
    <ImageOff className="h-4 w-4 text-ink-400" aria-hidden="true" />
  ) : video ? (
    <Play className="h-4 w-4 text-navy-900" aria-hidden="true" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
  );
  const cls = "flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink-100 bg-ink-50";
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Voir les médias de ${alt}`}
      className={`${cls} hover:border-gold-500`}
      style={{ width: size, height: size }}
    >
      {inner}
    </button>
  ) : (
    <span className={cls} style={{ width: size, height: size }}>
      {inner}
    </span>
  );
};
