import React, { useEffect } from "react";
import { Check, Smartphone } from "lucide-react";
import { Chips } from "@/shared/ui";
import type { CheckoutPaymentMethod } from "@/services/api/contract/domains/shop.types";
import { usePaymentMethods } from "@/shared/components/payment";
import { PAYMENT_LABELS } from "../../services/order.service";

const ALL_METHODS: CheckoutPaymentMethod[] = ["wave", "orange_money"];

/** Moyens activés par l'admin (Paiements → Moyens de paiement) ; tous tant que la liste n'est pas lue. */
export function useCheckoutMethods(value: CheckoutPaymentMethod, onChange: (m: CheckoutPaymentMethod) => void) {
  const { methods, loading } = usePaymentMethods();
  const active =
    loading || !methods.length ? ALL_METHODS : ALL_METHODS.filter((id) => methods.some((m) => m.operator === id));
  useEffect(() => {
    if (!active.includes(value)) onChange(active[0]);
  }, [active, value, onChange]);
  return active;
}

/** Choix du moyen de paiement : lignes à cocher (mobile / tablette), pastilles (ordinateur). */
export const PaymentPicker: React.FC<{
  paymentMethod: CheckoutPaymentMethod;
  setPaymentMethod: (m: CheckoutPaymentMethod) => void;
}> = ({ paymentMethod, setPaymentMethod }) => {
  const methods = useCheckoutMethods(paymentMethod, setPaymentMethod);
  return (
    <div>
      <p id="cart-payment" className="mb-2 text-[13px] font-semibold text-navy-900">
        Moyen de paiement
      </p>
      {/* Mobile et tablette : grandes lignes à cocher (maquette « Paiement ») ; ordinateur : pastilles */}
      <div role="radiogroup" aria-labelledby="cart-payment" className="grid gap-2 lg:hidden">
        {methods.map((id) => {
          const selected = paymentMethod === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setPaymentMethod(id)}
              className={`flex h-14 items-center gap-3 rounded-xl border bg-white px-3.5 text-left text-[14.5px] font-semibold text-navy-900 transition-colors active:bg-ink-50 ${
                selected ? "border-navy-900 ring-1 ring-navy-900" : "border-ink-200"
              }`}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-800"
                aria-hidden="true"
              >
                <Smartphone className="h-[18px] w-[18px]" />
              </span>
              {PAYMENT_LABELS[id]}
              <span
                aria-hidden="true"
                className={`ml-auto flex h-6 w-6 items-center justify-center rounded-full border ${
                  selected ? "border-navy-900 bg-navy-900 text-on-strong" : "border-ink-300 bg-white"
                }`}
              >
                {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="hidden lg:block">
        <Chips<CheckoutPaymentMethod>
          items={methods.map((id) => ({ id, label: PAYMENT_LABELS[id] }))}
          value={paymentMethod}
          onChange={setPaymentMethod}
        />
      </div>
    </div>
  );
};
