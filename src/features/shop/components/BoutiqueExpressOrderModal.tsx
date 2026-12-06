import React, { useEffect, useRef, useState } from "react";
import { getSession } from "@/shared/shell";
import { MessageCircle } from "lucide-react";
import type { ProductDTO } from "@/services/api/contract/types";
import type { CheckoutRequestDTO, CheckoutResponseDTO } from "@/services/api/contract/domains/shop.types";
import { checkoutSchema, guestCheckoutSchema } from "@/services/api/contract/domains/shop.schemas";
import { useValidatedForm } from "@/shared/validation";
import { Button, Dialog, Input, Notice, PhoneInput, PriceDisplay, Select } from "@/shared/ui";
import { DELIVERY_CITIES } from "../constants/categories";
import { PAYMENT_LABELS, placeOrder } from "../services/order.service";
import { ProductThumb } from "./ProductThumb";
import { useCheckoutMethods } from "./CartDrawer/PaymentPicker";

interface BoutiqueExpressOrderModalProps {
  product: ProductDTO | null;
  onClose: () => void;
  /** Appelé seulement après confirmation du serveur. */
  onOrdered: (result: CheckoutResponseDTO) => void;
}

const FORM_ID = "boutique-express-order";
const nationalPhone = (p?: string) => (p || "").replace(/^\s*\+?221\s*/, "");

/** Commande express d'un produit (avec ou sans compte) : enregistrée par le serveur, paiement Wave / Orange Money ensuite. */
export const BoutiqueExpressOrderModal: React.FC<BoutiqueExpressOrderModalProps> = ({
  product,
  onClose,
  onOrdered,
}) => {
  const loggedIn = getSession().isLoggedIn;
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(
    loggedIn ? checkoutSchema : guestCheckoutSchema,
  );
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Dakar");
  const [paymentMethod, setPaymentMethod] = useState<keyof typeof PAYMENT_LABELS>("wave");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const paymentOptions = useCheckoutMethods(paymentMethod, setPaymentMethod).map((v) => ({
    value: v,
    label: PAYMENT_LABELS[v],
  }));

  // Pré-remplissage avec le compte connecté à chaque ouverture.
  useEffect(() => {
    if (!product) return;
    setFormError(null);
    setServerErrors(null);
    if (getSession().isLoggedIn) {
      setFullName((v) => v || getSession().user.fullName || "");
      setPhone((v) => v || nationalPhone(getSession().user.phone));
    }
  }, [product, setServerErrors]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || submitting) return;
    setFormError(null);
    const values = {
      items: [{ productId: product.id, quantity: 1 }],
      paymentMethod,
      channel: "EXPRESS",
      customer: {
        fullName: fullName || undefined,
        phone: phone || undefined,
        address: city,
        region: city === "Autre région" ? undefined : city,
      },
    };
    await submit(
      values,
      async (data) => {
        setSubmitting(true);
        const r = await placeOrder(data as CheckoutRequestDTO);
        setSubmitting(false);
        if (!r.ok) {
          setServerErrors(r.fieldErrors);
          setFormError(r.error);
          return;
        }
        onOrdered(r.data);
      },
      formRef.current,
    );
  };

  return (
    <Dialog
      open={!!product}
      onClose={onClose}
      title="Commande express"
      description={
        loggedIn
          ? "Votre commande est enregistrée dans votre espace ; vous réglez ensuite par Wave ou Orange Money."
          : "Sans création de compte : la commande est enregistrée, puis vous réglez par Wave ou Orange Money."
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Annuler
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            variant="secondary"
            loading={submitting}
            icon={<MessageCircle className="h-4 w-4" />}
          >
            {submitting ? "Enregistrement…" : "Commander"}
          </Button>
        </>
      }
    >
      {product && (
        <form id={FORM_ID} ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-ink-50 p-3">
            <span className="flex h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface">
              <ProductThumb product={product} width={240} className="h-full w-full p-1" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14.5px] font-bold text-navy-900">{product.name}</p>
              <PriceDisplay amountFcfa={product.priceFCFA} className="text-[15px]" />
            </div>
          </div>
          {formError && <Notice tone="error">{formError}</Notice>}
          <Input
            label="Nom complet"
            name="customer.fullName"
            required={!loggedIn}
            autoComplete="name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              clearError("customer.fullName");
            }}
            error={errors["customer.fullName"]}
          />
          <PhoneInput
            label="Téléphone (Wave / Orange Money)"
            name="customer.phone"
            required={!loggedIn}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              clearError("customer.phone");
            }}
            error={errors["customer.phone"]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Ville de livraison"
              name="customer.address"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              options={DELIVERY_CITIES}
              error={errors["customer.address"]}
            />
            <Select
              label="Paiement"
              name="paymentMethod"
              value={paymentMethod}
              onChange={(e) => {
                setPaymentMethod(e.target.value as keyof typeof PAYMENT_LABELS);
                clearError("paymentMethod");
              }}
              options={paymentOptions}
              error={errors.paymentMethod}
            />
          </div>
          {errors["items.0.productId"] && (
            <p className="text-[12.5px] text-danger-500">{errors["items.0.productId"]}</p>
          )}
          <p className="flex items-start gap-2.5 rounded-2xl bg-navy-50 p-3 text-[13px] text-navy-800">
            <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
            Après enregistrement, vous réglez par {PAYMENT_LABELS[paymentMethod]} depuis la confirmation. La commande
            reste « en attente de paiement » jusqu'à la confirmation du paiement.
          </p>
        </form>
      )}
    </Dialog>
  );
};
