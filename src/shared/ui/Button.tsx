import React from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "soft" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const VARIANTS: Record<ButtonVariant, string> = {
  /** Marine plein — action principale */
  primary: "bg-navy-900 text-on-strong hover:bg-navy-800",
  /** Or plein — appel à l'action commercial (devis, panier, inscription) */
  secondary: "bg-gold-500 text-navy-950 hover:bg-gold-400",
  /** Contour marine */
  outline: "border-2 border-navy-900 bg-white text-navy-900 hover:bg-ink-100",
  /** Texte seul */
  ghost: "text-navy-900 hover:bg-ink-100",
  /** Fond or très clair (ex. « Ajouter + ») */
  soft: "border border-gold-500 bg-gold-50 text-gold-700 hover:bg-gold-100",
  danger: "bg-danger-500 text-on-strong hover:opacity-90",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-[13px] gap-1.5",
  md: "h-11 px-6 text-[14.5px] gap-2",
  lg: "h-12 px-7 text-[15.5px] gap-2.5",
  icon: "h-10 w-10 justify-center",
};

/** Classes d'un bouton — utile pour styler un <a> comme un bouton. */
export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra = "") {
  return `inline-flex items-center justify-center whitespace-nowrap rounded-full font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${extra}`;
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** Icône avant le texte */
  icon?: React.ReactNode;
  /** Icône après le texte (ex. flèche) */
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading,
      icon,
      iconRight,
      fullWidth,
      className = "",
      children,
      disabled,
      type = "button",
      ...rest
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, size, `${fullWidth ? "w-full" : ""} ${className}`)}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
      {!loading && iconRight}
    </button>
  ),
);
Button.displayName = "Button";
