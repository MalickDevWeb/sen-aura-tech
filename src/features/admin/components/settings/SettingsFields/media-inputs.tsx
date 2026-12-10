/** Champs date / heure et image des paramètres. */
import React, { useRef, useState } from "react";
import { ImageIcon, Upload, X } from "lucide-react";
import { Button, Input, inputClass } from "@/shared/ui";
import { uploadToCloudinary } from "@/services/api/cloudinary";
export { ImageListInput } from "./image-list-input";

/* ---------------- Date et heure ---------------- */
function toLocalInput(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const DateTimeInput: React.FC<{
  label: string;
  hint?: string;
  value: string;
  onChange: (iso: string) => void;
}> = ({ label, hint, value, onChange }) => (
  <Input
    type="datetime-local"
    label={label}
    hint={hint}
    value={toLocalInput(value)}
    onChange={(e) => {
      const d = new Date(e.target.value);
      onChange(e.target.value && !Number.isNaN(d.getTime()) ? d.toISOString() : "");
    }}
  />
);

/* ---------------- Image : URL, import Cloudinary, modèles ---------------- */
export const ImageInput: React.FC<{
  label: string;
  hint?: string;
  value: string;
  onChange: (url: string) => void;
  folder: string;
  presets?: { label: string; url: string }[];
  shape?: "square" | "wide";
  name?: string;
  invalid?: string | null;
}> = ({ label, hint, value, onChange, folder, presets, shape = "square", name, invalid }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ percent: number; stage: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    setProgress({ percent: 0, stage: "Préparation…" });
    try {
      const res = await uploadToCloudinary(file, folder, "image", (percent, stage) => setProgress({ percent, stage }));
      if (!res.success || !res.secure_url) throw new Error(res.message || "Import refusé");
      onChange(res.secure_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import impossible. Réessayez.");
    } finally {
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div>
      <p className="mb-1 text-[13px] font-semibold text-navy-900">{label}</p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink-200 bg-ink-50 text-ink-400 ${
            shape === "wide" ? "h-24 w-full sm:w-40" : "h-24 w-24"
          }`}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt=""
              referrerPolicy="no-referrer"
              className={`h-full w-full ${shape === "wide" ? "object-cover" : "object-contain"}`}
            />
          ) : (
            <ImageIcon className="h-7 w-7" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input
            type="url"
            name={name}
            aria-invalid={!!invalid || undefined}
            aria-label={`${label} — adresse de l'image`}
            value={value || ""}
            placeholder="https://…"
            onChange={(e) => onChange(e.target.value)}
            className={inputClass}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<Upload className="h-4 w-4" />}
              loading={!!progress}
              onClick={() => fileRef.current?.click()}
            >
              {progress ? `${progress.stage} ${progress.percent}%` : "Importer une image"}
            </Button>
            {value && (
              <Button variant="ghost" size="sm" icon={<X className="h-4 w-4" />} onClick={() => onChange("")}>
                Retirer
              </Button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
              }}
            />
          </div>
          {(error || invalid) && (
            <p role="alert" className="text-[12.5px] text-danger-500">
              {error || invalid}
            </p>
          )}
          {hint && !error && !invalid && <p className="text-[12.5px] text-ink-600">{hint}</p>}
        </div>
      </div>
      {presets && presets.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[12.5px] font-semibold text-ink-600">Ou choisir un modèle</p>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                key={p.url}
                type="button"
                title={p.label}
                aria-label={p.label}
                aria-pressed={value === p.url}
                onClick={() => onChange(p.url)}
                className={`h-12 w-12 overflow-hidden rounded-lg border-2 transition-colors ${value === p.url ? "border-gold-500" : "border-transparent hover:border-ink-200"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
