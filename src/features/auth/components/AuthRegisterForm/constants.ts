export const ROLE_OPTIONS = [
  { value: "CLIENT", label: "Particulier / Client" },
  { value: "PROFESSIONAL", label: "Prestataire Pro" },
  { value: "FORMATEUR", label: "Formateur Academy" },
  { value: "VENDEUR", label: "Boutique & Vendeur" },
];

export const FIELD_ORDER = ["fullName", "phone", "email", "pin", "confirmPin"] as const;
export const invalidBorder = "[&_div:has(>input[aria-invalid=true])]:border-danger-500";
export const legendClass =
  "mb-3 flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.12em] text-navy-900";
export const stepClass =
  "flex h-5 w-5 items-center justify-center rounded-full bg-gold-500 text-[11px] font-extrabold text-navy-950";
