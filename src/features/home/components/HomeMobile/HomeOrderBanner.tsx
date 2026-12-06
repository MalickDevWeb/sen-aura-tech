/**
 * Bandeau en haut de l'accueil mobile : affiché uniquement si le visiteur a une commande en cours
 * (connecté : GET /api/client/orders ; sans compte : commande passée dans ce navigateur).
 */
import React, { useCallback, useEffect, useState } from "react";
import { ArrowRight, Package } from "lucide-react";
import { isModuleOn, useSystemConfig } from "@/config/system-config";
import type { ClientOrderDTO } from "@/services/api/contract/domains/workspace";
import { clientApi } from "@/services/api/endpoints/client";
import { sessionActions, sessionData, useAppEvent, useSession, useSiteNav } from "@/shared/shell";
import { appStorage } from "@/shared/storage";
import { ICON_STROKE } from "@/shared/ui";
import { GUEST_CLAIMS_KEY, pickBannerOrder, type ActiveOrderBanner, type StoredOrderClaim } from "./orderBanner";

function readGuestOrder(): ActiveOrderBanner | null {
  const claims = appStorage.local.getJSON<StoredOrderClaim[]>(GUEST_CLAIMS_KEY, []);
  return pickBannerOrder(sessionData.orders, Array.isArray(claims) ? claims : []);
}

export const HomeOrderBanner: React.FC = () => {
  const config = useSystemConfig();
  const session = useSession();
  const { navigate, openAuth } = useSiteNav();
  const shopOpen = isModuleOn(config, "boutique");
  const hasAccount = session.isLoggedIn && !session.readOnly && Boolean(session.user.id) && session.user.id !== "guest";

  const [serverOrders, setServerOrders] = useState<ClientOrderDTO[] | null>(null);
  const [tick, setTick] = useState(0);

  const loadAccountOrders = useCallback(async () => {
    if (!shopOpen || !hasAccount) {
      setServerOrders(null);
      return;
    }
    const res = await clientApi.orders();
    if (res.ok && res.data?.orders) {
      setServerOrders(res.data.orders);
    }
  }, [shopOpen, hasAccount]);

  useEffect(() => {
    let alive = true;
    if (!shopOpen || !hasAccount) {
      setServerOrders(null);
      return;
    }
    void clientApi.orders().then((res) => {
      if (alive && res.ok && res.data?.orders) setServerOrders(res.data.orders);
    });
    return () => {
      alive = false;
    };
  }, [shopOpen, hasAccount, session.user.id]);

  useAppEvent("ORDER_COMPLETED", () => {
    setTick((t) => t + 1);
    void loadAccountOrders();
  });
  useAppEvent("USER_LOGGED_OUT", () => {
    setServerOrders(null);
    setTick((t) => t + 1);
  });

  if (!shopOpen) return null;
  void tick;

  const banner = hasAccount ? pickBannerOrder(serverOrders ?? sessionData.orders) : readGuestOrder();

  if (!banner) return null;

  const openOrders = () => {
    if (!session.isLoggedIn) return openAuth({ toDashboard: true });
    if (session.role !== "CLIENT") {
      void sessionActions.switchRole("CLIENT").finally(() => navigate("dashboard"));
      return;
    }
    navigate("dashboard");
  };

  return (
    <button
      type="button"
      onClick={openOrders}
      className="mb-4 flex min-h-11 w-full items-center gap-2.5 rounded-2xl border border-gold-500/40 bg-gold-50 px-3.5 py-2.5 text-left text-[13.5px] font-semibold text-navy-900 shadow-card transition-colors active:bg-gold-100"
    >
      <Package className="h-[18px] w-[18px] shrink-0 text-gold-700" strokeWidth={ICON_STROKE} aria-hidden="true" />
      <span className="min-w-0 flex-1 leading-snug">
        Votre commande <span className="font-extrabold">{banner.id}</span> : {banner.statusLabel}
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
    </button>
  );
};
