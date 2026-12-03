import { useState, useEffect, useRef } from "react";
import { store } from "@/shared/state/store";
import { eventBus, EVENTS } from "@/shared/state/event-bus";
import { sanitizeSenegalPhoneInput, detectSenegalCarrier } from "@/shared/utils/phoneValidator";
import { useValidatedForm } from "@/shared/validation";
import { checkoutSchema, guestCheckoutSchema } from "@/services/api/contract/domains/shop.schemas";
import type {
  CheckoutPaymentMethod,
  CheckoutRequestDTO,
  CheckoutResponseDTO,
} from "@/services/api/contract/domains/shop.types";
import { openPaymentOnWhatsApp, placeOrder } from "../../services/order.service";

/** Panier : contenu, coordonnées de livraison, moyen de paiement et validation de la commande. */
export function useCart(isOpen: boolean) {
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

  return {
    phoneNumber,
    setPhoneNumber,
    fullName,
    setFullName,
    address,
    setAddress,
    paymentMethod,
    setPaymentMethod,
    isProcessing,
    error,
    setError,
    orderSuccess,
    setOrderSuccess,
    loggedIn,
    errors,
    clearError,
    formRef,
    cart,
    itemCount,
    totalFCFA,
    carrier,
    decrement,
    handleCheckout,
    lineError,
  };
}

export type CartState = ReturnType<typeof useCart>;
