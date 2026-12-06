import React from "react";
import { ShieldCheck, ShoppingBag } from "lucide-react";
import { CelebrationOverlay } from "@/shared/components/CelebrationOverlay";
import { Button, Drawer, EmptyState, Notice, PriceDisplay } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { PAYMENT_LABELS } from "../../services/order.service";
import { CartDelivery } from "./CartDelivery";
import { CartItemList } from "./CartItemList";
import { OrderPaymentStep } from "../OrderPaymentStep";
import { useCart } from "./useCart";
import { useClaimGuestOrders } from "./useClaimGuestOrders";
import { GuestOrderFollowUp } from "../GuestOrderFollowUp";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currency: "FCFA" | "EUR";
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose, currency }) => {
  const { navigate, openAuth } = useSiteNav();
  const goToBoutique = () => navigate("boutique");
  const c = useCart(isOpen);
  useClaimGuestOrders();
  const {
    paymentMethod,
    isProcessing,
    error,
    setError,
    orderSuccess,
    setOrderSuccess,
    cart,
    itemCount,
    totalFCFA,
    decrement,
    handleCheckout,
    lineError,
  } = c;
  const closeSuccess = () => {
    setOrderSuccess(null);
    onClose();
  };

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
          onClose={closeSuccess}
          payment={
            <>
              <OrderPaymentStep result={orderSuccess} />
              {orderSuccess.claimToken && <GuestOrderFollowUp result={orderSuccess} onClose={closeSuccess} />}
            </>
          }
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
            <CartItemList cart={cart} decrement={decrement} lineError={lineError} />

            <CartDelivery c={c} openAuth={openAuth} />
          </div>
        )}
      </Drawer>
    </>
  );
};
