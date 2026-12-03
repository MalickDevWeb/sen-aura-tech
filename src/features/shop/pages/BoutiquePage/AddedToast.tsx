import React from "react";
import { CheckCircle2, X } from "lucide-react";
import { Button, cardClass } from "@/shared/ui";
import type { BoutiqueState } from "./types";

/** Confirmation « Ajouté au panier ». */
export const AddedToast: React.FC<{ cartState: BoutiqueState["cartState"]; openCart: () => void }> = ({
  cartState,
  openCart,
}) =>
  cartState.addedToast ? (
    <div
      role="status"
      className={`${cardClass} fixed inset-x-4 bottom-24 z-40 flex items-center gap-3 p-3 pr-2 shadow-raised sm:inset-x-auto sm:right-6 sm:w-[380px]`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-500 text-navy-950">
        <CheckCircle2 className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold text-navy-900">Ajouté au panier</p>
        <p className="truncate text-[12.5px] text-ink-600">
          {cartState.addedToast.quantity > 1 ? `${cartState.addedToast.quantity} × ` : ""}
          {cartState.addedToast.name}
        </p>
      </div>
      <Button size="sm" onClick={openCart}>
        Voir le panier
      </Button>
      <button
        type="button"
        onClick={() => cartState.setAddedToast(null)}
        aria-label="Fermer"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-500 hover:bg-ink-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  ) : null;
