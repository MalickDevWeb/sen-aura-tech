/**
 * Formulaire de création / modification de l'espace admin, dans le Dialog partagé.
 * Remplace les suites de « prompt » : tous les champs sur un seul écran, validés avant envoi.
 * `schema` (zod, celui du contrat de la route) : aucun envoi si invalide, message sous chaque champ ;
 * `onSubmit` reçoit les valeurs saisies et les données nettoyées par le schéma, et renvoie un message
 * d'erreur, `{ fieldErrors }` (400 du serveur) ou rien en cas de succès.
 */
import React, { useEffect, useRef, useState } from "react";
import { Button, Dialog, Input, PhoneInput, Select, Textarea, Notice } from "@/shared/ui";
import { useValidatedForm, z } from "@/shared/validation";
import { AdminImageField } from "./AdminImageField";

export interface AdminField {
  name: string;
  label: string;
  type?: "text" | "email" | "number" | "tel" | "url" | "date" | "select" | "textarea" | "image";
  /** Champ « image » : dossier Cloudinary du téléversement. */
  folder?: string;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  options?: { value: string; label: string }[];
  min?: number;
}

export type AdminFormValues = Record<string, string>;

interface AdminFormDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  fields: AdminField[];
  initial?: AdminFormValues;
  submitLabel?: string;
  /** Schéma de validation (le même que celui du handler serveur). Sans schéma : champs requis seulement. */
  schema?: z.ZodTypeAny;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onSubmit: (values: AdminFormValues, data: any) => Promise<AdminSubmitResult> | AdminSubmitResult;
}

export type AdminSubmitResult = string | void | { error?: string; fieldErrors?: Record<string, string> | null };

const REQUIRED_ONLY = z.record(z.string(), z.unknown());

export const AdminFormDialog: React.FC<AdminFormDialogProps> = ({
  open,
  onClose,
  title,
  description,
  fields,
  initial,
  submitLabel = "Enregistrer",
  schema,
  onSubmit,
}) => {
  const [values, setValues] = useState<AdminFormValues>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const form = useValidatedForm(schema ?? REQUIRED_ONLY);
  const formId = `admin-form-${title.replace(/\W+/g, "-").toLowerCase()}`;

  useEffect(() => {
    if (!open) return;
    const start: AdminFormValues = {};
    for (const f of fields)
      start[f.name] = initial?.[f.name] ?? (f.type === "select" ? (f.options?.[0]?.value ?? "") : "");
    setValues(start);
    setError("");
    form.setServerErrors(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (name: string, v: string) => {
    setValues((s) => ({ ...s, [name]: v }));
    form.clearError(name);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const missing = fields.find((f) => f.required && !String(values[f.name] ?? "").trim());
    if (missing && !schema) {
      setError(`Le champ « ${missing.label} » est obligatoire.`);
      return;
    }
    // Champs vides facultatifs → absents (le schéma applique ses valeurs par défaut).
    const input: Record<string, string | undefined> = {};
    for (const f of fields) input[f.name] = values[f.name] === "" && !f.required ? undefined : values[f.name];
    await form.submit(
      input,
      async (data) => {
        setBusy(true);
        try {
          const res = await onSubmit(values, data);
          if (!res) return onClose();
          if (typeof res === "string") return setError(res);
          if (res.fieldErrors) form.setServerErrors(res.fieldErrors);
          setError(res.error || (res.fieldErrors ? "" : "Une erreur est survenue."));
        } catch (ex: any) {
          setError(ex?.message || "Une erreur est survenue.");
        } finally {
          setBusy(false);
        }
      },
      formRef.current,
    );
  };

  return (
    <Dialog
      open={open}
      onClose={() => !busy && onClose()}
      title={title}
      description={description}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Annuler
          </Button>
          <Button type="submit" form={formId} loading={busy}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <form ref={formRef} id={formId} onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
        {fields.map((f) => {
          const common = {
            name: f.name,
            label: f.label,
            required: f.required,
            hint: f.hint,
            error: form.errors[f.name] || undefined,
            value: values[f.name] ?? "",
          };
          if (f.type === "select")
            return (
              <Select
                key={f.name}
                {...common}
                options={f.options ?? []}
                onChange={(e) => set(f.name, e.target.value)}
              />
            );
          if (f.type === "textarea")
            return (
              <Textarea
                key={f.name}
                {...common}
                rows={3}
                placeholder={f.placeholder}
                onChange={(e) => set(f.name, e.target.value)}
                className="sm:col-span-2"
              />
            );
          if (f.type === "image")
            return (
              <AdminImageField
                key={f.name}
                {...common}
                folder={f.folder ?? "sen_aura_tech_uploads"}
                onChange={(url) => set(f.name, url)}
              />
            );
          if (f.type === "tel")
            return <PhoneInput key={f.name} {...common} onChange={(e) => set(f.name, e.target.value)} />;
          return (
            <Input
              key={f.name}
              {...common}
              type={f.type ?? "text"}
              min={f.min}
              inputMode={f.type === "number" ? "numeric" : undefined}
              placeholder={f.placeholder}
              autoComplete="off"
              onChange={(e) => set(f.name, e.target.value)}
            />
          );
        })}
        {form.errors._form && (
          <div className="sm:col-span-2">
            <Notice tone="error">{form.errors._form}</Notice>
          </div>
        )}
        {error && (
          <div className="sm:col-span-2">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
      </form>
    </Dialog>
  );
};
