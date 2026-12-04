import { useCallback, useState, useEffect, useRef } from "react";
import { cartActions, emit, getCart, getSession, on } from "@/shared/shell";
import { sanitizeSenegalPhoneInput, detectSenegalCarrier } from "@/shared/utils/phoneValidator";
import { useValidatedForm } from "@/shared/validation";
import { checkoutSchema, guestCheckoutSchema } from "@/services/api/contract/domains/shop.schemas";
import type {
  CheckoutPaymentMethod,
  CheckoutRequestDTO,
  CheckoutResponseDTO,
} from "@/services/api/contract/domains/shop.types";
import { placeOrder } from "../../services/order.service";

/** Panier : contenu, coordonnées de livraison, moyen de paiement et validation de la commande. */
export function useCart(isOpen: boolean) {
  const accountPhone = () =>
    getSession().isLoggedIn && getSession().user.phone && getSession().user.phone !== "+221"
      ? getSession().user.phone.replace("+221", "").trim()
      : "";
  const [phoneNumber, setPhoneNumber] = useState<string>(accountPhone);
  const [fullName, setFullName] = useState<string>(getSession().isLoggedIn ? getSession().user.fullName || "" : "");
  const [address, setAddress] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>("wave");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<CheckoutResponseDTO | null>(null);
  const [, setTick] = useState<number>(0);
  const loggedIn = getSession().isLoggedIn;
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(
    loggedIn ? checkoutSchema : guestCheckoutSchema,
  );
  const formRef = useRef<HTMLDivElement>(null);
  // Autre moyen choisi (ex. après « moyen indisponible ») : l'alerte liée au moyen disparaît, le panier reste intact.
  const choosePaymentMethod = useCallback(
    (m: CheckoutPaymentMethod) => {
      setPaymentMethod(m);
      clearError("paymentMethod");
    },
    [clearError],
  );

  useEffect(() => {
    const unsub1 = on("PRODUCT_ADDED_TO_CART", () => setTick((t) => t + 1));
    const unsub2 = on("ORDER_COMPLETED", () => setTick((t) => t + 1));
    const refill = () => {
      setTick((t) => t + 1);
      setPhoneNumber((v) => v || accountPhone());
      setFullName((v) => v || (getSession().isLoggedIn ? getSession().user.fullName || "" : ""));
    };
    // Connexion / restauration de session (USER_LOGGED_IN), changement de profil (ROLE_CHANGED), déconnexion.
    const unsub3 = on("ROLE_CHANGED", refill);
    const unsub4 = on("USER_LOGGED_OUT", () => setTick((t) => t + 1));
    const unsub5 = on("USER_LOGGED_IN", refill);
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

  const cart = getCart().items;
  const itemCount = cart.reduce((n, item) => n + item.quantity, 0);
  const totalFCFA = cart.reduce((sum, item) => sum + item.product.priceFCFA * item.quantity, 0);
  const carrier = detectSenegalCarrier(sanitizeSenegalPhoneInput(phoneNumber));

  const decrement = (productId: string) => {
    const item = getCart().items.find((i) => i.product.id === productId);
    if (!item) return;
    if (item.quantity > 1) {
      item.quantity -= 1;
      emit("PRODUCT_ADDED_TO_CART", { product: item.product, quantity: -1 });
    } else {
      cartActions.remove(productId);
    }
  };

  const handleCheckout = async () => {
    if (getCart().items.length === 0 || isProcessing) return;
    setError(null);
    const values = {
      items: getCart().items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      paymentMethod,
      channel: "PANIER",
      customer: {
        fullName: fullName.trim() || undefined,
        phone: phoneNumber.trim() || undefined,
        address,
        region: loggedIn ? getSession().user.region : undefined,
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
        // Le règlement se fait dans la confirmation (étape de paiement partagée).
        setOrderSuccess(r.data);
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
    setPaymentMethod: choosePaymentMethod,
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
