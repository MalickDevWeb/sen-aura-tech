import React from "react";
import { LogIn, MapPin, MessageCircle } from "lucide-react";
import { sanitizeSenegalPhoneInput, formatSenegalPhone } from "@/shared/utils/phoneValidator";
import { Input, PhoneInput } from "@/shared/ui";
import { PaymentPicker } from "./PaymentPicker";
import type { CartState } from "./useCart";

/** Coordonnées de livraison et moyen de paiement. */
export const CartDelivery: React.FC<{ c: CartState; openAuth: () => void }> = ({ c, openAuth }) => {
  const {
    formRef,
    loggedIn,
    fullName,
    setFullName,
    address,
    setAddress,
    phoneNumber,
    setPhoneNumber,
    paymentMethod,
    setPaymentMethod,
    carrier,
    errors,
    clearError,
  } = c;
  return (
    <section ref={formRef} aria-labelledby="cart-delivery" className="space-y-4 rounded-2xl bg-ink-50 p-4">
      <h3 id="cart-delivery" className="flex items-center gap-2 text-[14px] font-bold text-navy-900">
        <MapPin className="h-4 w-4 text-gold-600" aria-hidden="true" /> Livraison & paiement
      </h3>
      {!loggedIn && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-600">
          Commande sans compte possible.
          <button
            type="button"
            onClick={() => openAuth()}
            className="inline-flex items-center gap-1 font-semibold text-navy-800 underline underline-offset-2"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" /> Se connecter pour la suivre dans « Mes commandes »
          </button>
        </p>
      )}
      {!loggedIn && (
        <Input
          label="Nom complet"
          name="customer.fullName"
          required
          autoComplete="name"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            clearError("customer.fullName");
          }}
          error={errors["customer.fullName"]}
        />
      )}
      <Input
        label="Adresse de livraison"
        name="customer.address"
        required
        value={address}
        onChange={(e) => {
          setAddress(e.target.value);
          clearError("customer.address");
        }}
        placeholder="Quartier, ville, numéro"
        error={errors["customer.address"]}
      />
      <PhoneInput
        label="Numéro WhatsApp / Wave / Orange Money"
        name="customer.phone"
        required={!loggedIn}
        value={phoneNumber}
        onChange={(e) => {
          setPhoneNumber(formatSenegalPhone(sanitizeSenegalPhoneInput(e.target.value)));
          clearError("customer.phone");
        }}
        maxLength={12}
        hint={carrier ? `Opérateur détecté : ${carrier.name}` : undefined}
        error={errors["customer.phone"]}
      />
      <PaymentPicker paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod} />
      <p className="flex items-start gap-2 text-[12.5px] text-ink-600">
        <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
        La commande est d'abord enregistrée, puis le récapitulatif s'ouvre dans WhatsApp pour le règlement. Elle reste «
        en attente de paiement » jusqu'à la confirmation de SEN AURA TECH.
      </p>
    </section>
  );
};
