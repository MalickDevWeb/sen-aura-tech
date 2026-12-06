import React from "react";
import { cartActions } from "@/shared/shell";
import { Trash2 } from "lucide-react";
import { PriceDisplay } from "@/shared/ui";
import { QuantityStepper } from "@/shared/components/catalog";
import { ProductThumb } from "../ProductThumb";
import type { CartState } from "./useCart";

/** Lignes du panier : visuel, nom, quantité, prix et retrait. */
export const CartItemList: React.FC<Pick<CartState, "cart" | "decrement" | "lineError">> = ({
  cart,
  decrement,
  lineError,
}) => (
  <ul className="divide-y divide-ink-100">
    {cart.map((item, index) => (
      <li key={item.product.id} className="flex gap-3 py-3 first:pt-0">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink-50">
          {/* Vignette partagée : la miniature d'une vidéo, jamais la vidéo dans un <img> (image cassée) */}
          <ProductThumb product={item.product} width={160} className="h-full w-full p-1" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <p className="line-clamp-2 flex-1 text-[14px] font-semibold leading-snug text-navy-900">
              {item.product.name}
            </p>
            <button
              type="button"
              onClick={() => cartActions.remove(item.product.id)}
              aria-label={`Retirer ${item.product.name} du panier`}
              className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-danger-500 hover:bg-ink-100 hover:text-danger-500 lg:text-ink-500"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <QuantityStepper
              size="sm"
              min={0}
              value={item.quantity}
              onDecrement={() => decrement(item.product.id)}
              onIncrement={() => cartActions.add(item.product, 1)}
            />
            <PriceDisplay amountFcfa={item.product.priceFCFA * item.quantity} className="text-[14.5px]" />
          </div>
          {lineError(index) && <p className="mt-1 text-[12.5px] text-danger-500">{lineError(index)}</p>}
        </div>
      </li>
    ))}
  </ul>
);
