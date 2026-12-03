import React, { useState, useEffect, useRef } from "react";
import {
  Check,
  LogIn,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
} from "lucide-react";
import { store } from "@/shared/state/store";
import { eventBus, EVENTS } from "@/shared/state/event-bus";
import { CelebrationOverlay } from "@/shared/components/CelebrationOverlay";
import { sanitizeSenegalPhoneInput, formatSenegalPhone, detectSenegalCarrier } from "@/shared/utils/phoneValidator";
import { Button, Chips, Drawer, EmptyState, Input, Notice, PhoneInput, PriceDisplay } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { QuantityStepper } from "@/shared/components/catalog";
import { useValidatedForm } from "@/shared/validation";
import { checkoutSchema, guestCheckoutSchema } from "@/services/api/contract/domains/shop.schemas";
import type {
  CheckoutPaymentMethod,
  CheckoutRequestDTO,
  CheckoutResponseDTO,
} from "@/services/api/contract/domains/shop.types";
import { openPaymentOnWhatsApp, PAYMENT_LABELS, placeOrder } from "../services/order.service";

const PAYMENT_METHODS: CheckoutPaymentMethod[] = ["wave", "orange_money"];

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currency: "FCFA" | "EUR";
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose, currency }) => {
  const { navigate, openAuth } = useSiteNav();
  const goToBoutique = () => navigate("boutique");
  const accountPhone = () =>
    store.isLoggedIn && store.currentUser.phone && store.currentUser.phone !== "+221"
      ? store.currentUser.phone.replace("+221", "").trim()
      : "";
  const [phoneNumber, setPhoneNumber] = useState<string>(accountPhone);
  const [fullName, setFullName] = useState<string>(store.isLoggedIn ? store.currentUser.fullName || "" : "");
  const [address, setAddress] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>("wave");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<CheckoutResponseDTO | null>(null);
  const [, setTick] = useState<number>(0);
  const loggedIn = store.isLoggedIn;
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(
    loggedIn ? checkoutSchema : guestCheckoutSchema,
  );
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub1 = eventBus.subscribe(EVENTS.PRODUCT_ADDED_TO_CART, () => setTick((t) => t + 1));
    const unsub2 = eventBus.subscribe(EVENTS.ORDER_COMPLETED, () => setTick((t) => t + 1));
    const refill = () => {
      setTick((t) => t + 1);
      setPhoneNumber((v) => v || accountPhone());
      setFullName((v) => v || (store.isLoggedIn ? store.currentUser.fullName || "" : ""));
    };
    // Connexion / restauration de session (USER_LOGGED_IN), changement de profil (ROLE_CHANGED), déconnexion.
    const unsub3 = eventBus.subscribe(EVENTS.ROLE_CHANGED, refill);
    const unsub4 = eventBus.subscribe(EVENTS.USER_LOGGED_OUT, () => setTick((t) => t + 1));
    const unsub5 = eventBus.subscribe(EVENTS.USER_LOGGED_IN, refill);
    return () => {
      unsub5();
      unsub1();
      unsub2();
      unsub3();
      unsub4();
    };
  }, []);

  // Smooth-scroll (Lenis) : on le suspend tant que le panier est ouvert.
  useEffect(() => {
    if (!isOpen) return;
    (window as any).__lenis?.stop();
    return () => (window as any).__lenis?.start();
  }, [isOpen]);

  const cart = store.cart;
  const itemCount = cart.reduce((n, item) => n + item.quantity, 0);
  const totalFCFA = cart.reduce((sum, item) => sum + item.product.priceFCFA * item.quantity, 0);
  const carrier = detectSenegalCarrier(sanitizeSenegalPhoneInput(phoneNumber));

  const decrement = (productId: string) => {
    const item = store.cart.find((i) => i.product.id === productId);
    if (!item) return;
    if (item.quantity > 1) {
      item.quantity -= 1;
      eventBus.publish(EVENTS.PRODUCT_ADDED_TO_CART, { product: item.product, quantity: -1 });
    } else {
      store.removeFromCart(productId);
    }
  };

  const handleCheckout = async () => {
    if (store.cart.length === 0 || isProcessing) return;
    setError(null);
    const values = {
      items: store.cart.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      paymentMethod,
      channel: "PANIER",
      customer: {
        fullName: fullName.trim() || undefined,
        phone: phoneNumber.trim() || undefined,
        address,
        region: loggedIn ? store.currentUser.region : undefined,
      },
    };
    const valid = await submit(
      values,
      async (data) => {
        setIsProcessing(true);
        const r = await placeOrder(data as CheckoutRequestDTO, { clearCart: true });
        setIsProcessing(false);
        if (!r.ok) {
          setServerErrors(r.fieldErrors);
          setError(r.error);
          return;
        }
        setOrderSuccess(r.data);
        openPaymentOnWhatsApp(r.data);
      },
      formRef.current,
    );
    if (!valid) setError("Vérifiez les informations de livraison ci-dessus.");
  };

  /** Message d'erreur d'une ligne du panier (article indisponible, quantité). */
  const lineError = (index: number) => errors[`items.${index}.productId`] || errors[`items.${index}.quantity`];

  return (
    <>
      {orderSuccess && (
        <CelebrationOverlay
          orderId={orderSuccess.order.id}
          totalFCFA={orderSuccess.order.totalFCFA}
          customerName={orderSuccess.order.userName}
          customerPhone={orderSuccess.order.customerPhone}
          paymentMethod={`${PAYMENT_LABELS[orderSuccess.payment.method]} — en attente de paiement`}
          deliveryCity={orderSuccess.order.shippingAddress}
          currency={currency}
          items={orderSuccess.order.items.map((i) => ({
            title: i.product.name,
            quantity: i.quantity,
            unitPriceFCFA: i.product.priceFCFA,
            totalFCFA: i.lineTotalFCFA,
          }))}
          onClose={() => {
            setOrderSuccess(null);
            onClose();
          }}
        />
      )}

      <Drawer
        open={isOpen && !orderSuccess}
        onClose={onClose}
        title={
          <span className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-gold-600" aria-hidden="true" />
            Panier ({itemCount})
          </span>
        }
        footer={
          cart.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-[14px] text-ink-600">Total</span>
                <PriceDisplay amountFcfa={totalFCFA} className="text-[22px]" />
              </div>
              {error && (
                <Notice tone="error" onClose={() => setError(null)}>
                  {error}
                </Notice>
              )}
              <Button variant="secondary" size="lg" fullWidth loading={isProcessing} onClick={handleCheckout}>
                {isProcessing ? "Enregistrement de la commande…" : "Valider la commande"}
              </Button>
              <p className="flex items-center justify-center gap-1.5 text-[12px] text-ink-500">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Paiement {PAYMENT_LABELS[paymentMethod]}{" "}
                après enregistrement, confirmé par SEN AURA TECH
              </p>
            </div>
          )
        }
      >
        {cart.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" />}
            title="Votre panier est vide"
            text="Parcourez la boutique pour trouver ordinateurs, caméras, kits solaires et accessoires."
            action={
              <Button
                onClick={() => {
                  onClose();
                  goToBoutique();
                }}
              >
                Découvrir la boutique
              </Button>
            }
          />
        ) : (
          <div className="space-y-6">
            <ul className="divide-y divide-ink-100">
              {cart.map((item, index) => (
                <li key={item.product.id} className="flex gap-3 py-3 first:pt-0">
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink-50">
                    {item.product.image ? (
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <Package className="h-6 w-6 text-ink-300" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <p className="line-clamp-2 flex-1 text-[14px] font-semibold leading-snug text-navy-900">
                        {item.product.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => store.removeFromCart(item.product.id)}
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
                        onIncrement={() => store.addToCart(item.product, 1)}
                      />
                      <PriceDisplay amountFcfa={item.product.priceFCFA * item.quantity} className="text-[14.5px]" />
                    </div>
                    {lineError(index) && <p className="mt-1 text-[12.5px] text-danger-500">{lineError(index)}</p>}
                  </div>
                </li>
              ))}
            </ul>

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
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" /> Se connecter pour la suivre dans « Mes
                    commandes »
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
              <div>
                <p id="cart-payment" className="mb-2 text-[13px] font-semibold text-navy-900">
                  Moyen de paiement
                </p>
                {/* Mobile et tablette : grandes lignes à cocher (maquette « Paiement ») ; ordinateur : pastilles */}
                <div role="radiogroup" aria-labelledby="cart-payment" className="grid gap-2 lg:hidden">
                  {PAYMENT_METHODS.map((id) => {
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
                    items={PAYMENT_METHODS.map((id) => ({ id, label: PAYMENT_LABELS[id] }))}
                    value={paymentMethod}
                    onChange={setPaymentMethod}
                  />
                </div>
              </div>
              <p className="flex items-start gap-2 text-[12.5px] text-ink-600">
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
                La commande est d'abord enregistrée, puis le récapitulatif s'ouvre dans WhatsApp pour le règlement. Elle
                reste « en attente de paiement » jusqu'à la confirmation de SEN AURA TECH.
              </p>
            </section>
          </div>
        )}
      </Drawer>
    </>
  );
};
