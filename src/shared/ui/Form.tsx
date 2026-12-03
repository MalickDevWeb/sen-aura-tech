import React, { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/** Cadre de champ sans marge intérieure (conteneurs avec préfixe ou bouton intégré). */
const boxClass =
  "h-11 w-full rounded-xl border border-ink-200 bg-white text-[14px] text-navy-900 transition-colors focus-within:border-navy-900";

export const inputClass =
  "h-11 w-full rounded-xl border border-ink-200 bg-white px-4 text-[14px] text-navy-900 placeholder:text-ink-400 transition-colors focus:border-navy-900 focus:outline-none disabled:bg-ink-50 aria-[invalid=true]:border-danger-500";

interface FieldProps {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  /** Reçoit l'id à poser sur le contrôle */
  children: (id: string, describedBy?: string) => React.ReactNode;
}

/** Libellé + contrôle + aide/erreur, avec les liaisons d'accessibilité. */
export const Field: React.FC<FieldProps> = ({ label, hint, error, required, className = "", children }) => {
  const id = useId();
  const msgId = error || hint ? `${id}-msg` : undefined;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1 block text-[13px] font-semibold text-navy-900">
          {label}
          {required && <span className="text-danger-500"> *</span>}
        </label>
      )}
      {children(id, msgId)}
      {(error || hint) && (
        <p id={msgId} className={`mt-1 text-[12.5px] ${error ? "text-danger-500" : "text-ink-600"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
};

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, required, className = "", ...rest }, ref) => (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(id, d) => (
        <input
          ref={ref}
          id={id}
          aria-describedby={d}
          aria-invalid={!!error || undefined}
          required={required}
          className={inputClass}
          {...rest}
        />
      )}
    </Field>
  ),
);
Input.displayName = "Input";

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
};

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, hint, error, required, className = "", rows = 4, ...rest }, ref) => (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(id, d) => (
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          aria-describedby={d}
          aria-invalid={!!error || undefined}
          required={required}
          className={`${inputClass} h-auto py-3`}
          {...rest}
        />
      )}
    </Field>
  ),
);
Textarea.displayName = "Textarea";

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
};

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, required, options, placeholder, className = "", ...rest }, ref) => (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(id, d) => (
        <select
          ref={ref}
          id={id}
          aria-describedby={d}
          aria-invalid={!!error || undefined}
          required={required}
          className={inputClass}
          {...rest}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  ),
);
Select.displayName = "Select";

/** Téléphone sénégalais : indicatif +221 fixe. */
export const PhoneInput = React.forwardRef<HTMLInputElement, Omit<InputProps, "type">>(
  ({ label = "Téléphone", hint, error, required, className = "", ...rest }, ref) => (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(id, d) => (
        <div
          className={`${boxClass} flex items-center gap-2 overflow-hidden has-[input[aria-invalid=true]]:border-danger-500`}
        >
          <span className="flex h-full items-center gap-1.5 border-r border-ink-200 px-3 text-[13.5px] font-semibold text-navy-900">
            <span aria-hidden="true">🇸🇳</span> +221
          </span>
          <input
            ref={ref}
            id={id}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            aria-describedby={d}
            aria-invalid={!!error || undefined}
            required={required}
            className="h-full min-w-0 flex-1 bg-transparent pr-4 text-[14px] text-navy-900 placeholder:text-ink-400 focus:outline-none"
            placeholder="77 123 45 67"
            {...rest}
          />
        </div>
      )}
    </Field>
  ),
);
PhoneInput.displayName = "PhoneInput";

/** Code PIN masqué avec bouton afficher/masquer. */
export const PinInput = React.forwardRef<HTMLInputElement, Omit<InputProps, "type">>(
  ({ label = "Code PIN", hint, error, required, className = "", ...rest }, ref) => {
    const [visible, setVisible] = useState(false);
    return (
      <Field label={label} hint={hint} error={error} required={required} className={className}>
        {(id, d) => (
          <div
            className={`${boxClass} flex items-center overflow-hidden has-[input[aria-invalid=true]]:border-danger-500`}
          >
            <input
              ref={ref}
              id={id}
              type={visible ? "text" : "password"}
              inputMode="numeric"
              autoComplete="current-password"
              aria-describedby={d}
              aria-invalid={!!error || undefined}
              required={required}
              className="h-full min-w-0 flex-1 bg-transparent px-4 text-[14px] tracking-[0.3em] text-navy-900 placeholder:tracking-normal placeholder:text-ink-400 focus:outline-none"
              placeholder="Entrez votre code PIN"
              {...rest}
            />
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? "Masquer le code" : "Afficher le code"}
              className="flex h-full w-11 items-center justify-center text-ink-500 hover:text-navy-900"
            >
              {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        )}
      </Field>
    );
  },
);
PinInput.displayName = "PinInput";
