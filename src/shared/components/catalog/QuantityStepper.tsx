import React from "react";
import { Minus, Plus } from "lucide-react";

interface QuantityStepperProps {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  min?: number;
  max?: number;
  size?: "sm" | "md";
  label?: string;
}

/** Sélecteur de quantité « – 1 + » (fiche produit, panier). */
export const QuantityStepper: React.FC<QuantityStepperProps> = ({
  value,
  onDecrement,
  onIncrement,
  min = 1,
  max,
  size = "md",
  label = "Quantité",
}) => {
  const box = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const btn = `flex ${box} items-center justify-center rounded-full text-navy-900 transition-colors hover:bg-ink-100 disabled:opacity-40 disabled:hover:bg-transparent`;
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-full border border-ink-200 bg-white p-0.5"
    >
      <button
        type="button"
        onClick={onDecrement}
        disabled={value <= min && min > 0}
        aria-label="Diminuer la quantité"
        className={btn}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span
        aria-live="polite"
        className={`min-w-8 text-center font-bold text-navy-900 ${size === "sm" ? "text-[13px]" : "text-[15px]"}`}
      >
        {value}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={max !== undefined && value >= max}
        aria-label="Augmenter la quantité"
        className={btn}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
