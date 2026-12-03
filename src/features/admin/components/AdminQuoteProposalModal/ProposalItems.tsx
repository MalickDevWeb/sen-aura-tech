/** Proposition commerciale (admin) : tableau éditable des lignes de prestation. */
import React from "react";
import { Plus, Trash2 } from "lucide-react";
import type { QuoteItemDTO } from "@/services/api/contracts";
import { formatCurrency } from "@/config/constants";
import type { FieldErrors } from "@/shared/validation";
import { Button, inputClass } from "@/shared/ui";

interface ProposalItemsProps {
  items: QuoteItemDTO[];
  errors: FieldErrors;
  currency: "FCFA" | "EUR";
  setItems: (next: QuoteItemDTO[]) => void;
  updateItem: (index: number, field: keyof QuoteItemDTO, value: any) => void;
  recompute: (next: QuoteItemDTO[]) => void;
}

export const ProposalItems: React.FC<ProposalItemsProps> = ({
  items,
  errors,
  currency,
  setItems,
  updateItem,
  recompute,
}) => (
  <fieldset className="rounded-2xl border border-ink-100">
    <legend className="sr-only">Détail des prestations</legend>
    <div className="flex items-center justify-between gap-3 border-b border-ink-100 bg-ink-50 px-4 py-2.5">
      <span className="text-[13px] font-semibold text-navy-900">Détail des prestations</span>
      <Button
        size="sm"
        variant="soft"
        icon={<Plus className="h-4 w-4" />}
        onClick={() => setItems([...items, { description: "", quantity: 1, unitPriceFCFA: 0, totalFCFA: 0 }])}
      >
        Ajouter une ligne
      </Button>
    </div>
    <ul className="divide-y divide-ink-100">
      {items.map((it, idx) => (
        <li key={idx} className="grid grid-cols-2 items-center gap-2 px-4 py-3 sm:grid-cols-[1fr_5rem_8rem_8rem_auto]">
          <input
            name={`items.${idx}.description`}
            aria-invalid={!!errors[`items.${idx}.description`] || undefined}
            aria-label={`Description de la ligne ${idx + 1}`}
            value={it.description}
            placeholder="Description de la prestation"
            onChange={(e) => updateItem(idx, "description", e.target.value)}
            className={`${inputClass} col-span-2 h-10 sm:col-span-1`}
          />
          <input
            name={`items.${idx}.quantity`}
            aria-invalid={!!errors[`items.${idx}.quantity`] || undefined}
            aria-label={`Quantité de la ligne ${idx + 1}`}
            type="number"
            min={1}
            value={it.quantity}
            onChange={(e) => updateItem(idx, "quantity", Number(e.target.value))}
            className={`${inputClass} h-10 text-center`}
          />
          <input
            name={`items.${idx}.unitPriceFCFA`}
            aria-invalid={!!errors[`items.${idx}.unitPriceFCFA`] || undefined}
            aria-label={`Prix unitaire FCFA de la ligne ${idx + 1}`}
            type="number"
            min={0}
            step={5000}
            value={it.unitPriceFCFA}
            onChange={(e) => updateItem(idx, "unitPriceFCFA", Number(e.target.value))}
            className={`${inputClass} h-10`}
          />
          <span className="whitespace-nowrap text-[13.5px] font-semibold text-navy-900 sm:text-right">
            {formatCurrency(it.totalFCFA, currency)}
          </span>
          <button
            type="button"
            onClick={() => recompute(items.filter((_, i) => i !== idx))}
            aria-label={`Supprimer la ligne ${idx + 1}`}
            className="flex h-9 w-9 items-center justify-center justify-self-end rounded-full text-danger-500 hover:bg-ink-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {(() => {
            const lineError = ["description", "quantity", "unitPriceFCFA", "totalFCFA"]
              .map((k) => errors[`items.${idx}.${k}`])
              .find(Boolean);
            return lineError ? (
              <p role="alert" className="col-span-2 text-[12.5px] text-danger-500 sm:col-span-5">
                Ligne {idx + 1} : {lineError}
              </p>
            ) : null;
          })()}
        </li>
      ))}
      {!items.length && (
        <li className="px-4 py-4 text-center text-[13px] text-ink-600">
          Aucune ligne : le montant total sera publié seul.
        </li>
      )}
    </ul>
  </fieldset>
);
