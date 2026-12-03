/** Onglet « Ventes & analytics » : chiffres calculés sur les commandes réelles (hors annulées). */
import React, { useMemo } from "react";
import { Package, ShoppingBag, TrendingUp, Wallet } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { getActiveSystemConfig } from "@/config/system-config";
import { Card, CardHeader, Chart, EmptyState, Notice, StatCard, dailySeries } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { normalizeOrderStatus, orderTotal } from "../../hooks/useVendorSpace";

interface VendorAnalyticsTabProps {
  orders: any[];
  currency: "FCFA" | "EUR";
  pendingOrders: number;
  onGoOrders: () => void;
}

export const VendorAnalyticsTab: React.FC<VendorAnalyticsTabProps> = ({
  orders,
  currency,
  pendingOrders,
  onGoOrders,
}) => {
  const validOrders = orders.filter((o) => normalizeOrderStatus(o.status) !== "ANNULEE");
  const revenue = validOrders.reduce((s, o) => s + orderTotal(o), 0);
  const commissionPct = Number(getActiveSystemConfig().commissions?.marketplaceVendorPercent) || 0;
  const series = useMemo(
    () => dailySeries(validOrders, (o) => o.createdAt, { value: orderTotal, days: 30 }),
    [validOrders],
  );
  const revenue30 = series.reduce((s, d) => s + d.value, 0);
  const topProducts = useMemo(() => {
    const m = new Map<string, { name: string; qty: number; amount: number }>();
    for (const o of validOrders) {
      for (const it of Array.isArray(o.items) ? o.items : []) {
        const name = it?.product?.name;
        if (!name) continue;
        const qty = Number(it.quantity) || 1;
        const cur = m.get(name) || { name, qty: 0, amount: 0 };
        cur.qty += qty;
        cur.amount += qty * (Number(it?.lineTotalFCFA ? it.lineTotalFCFA / qty : it?.product?.priceFCFA) || 0);
        m.set(name, cur);
      }
    }
    return [...m.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [validOrders]);

  return (
    <>
      <TabHeader
        title="Ventes & analytics"
        subtitle="Chiffres calculés à partir de vos commandes enregistrées (hors commandes annulées)."
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          value={formatCurrency(revenue, currency)}
          label="Chiffre d'affaires"
          tone="navy"
        />
        <StatCard icon={<ShoppingBag className="h-5 w-5" />} value={validOrders.length} label="Commandes" tone="info" />
        <StatCard
          icon={<Package className="h-5 w-5" />}
          value={formatCurrency(validOrders.length ? Math.round(revenue / validOrders.length) : 0, currency)}
          label="Panier moyen"
          tone="gold"
        />
        <StatCard
          icon={<Wallet className="h-5 w-5" />}
          value={formatCurrency(Math.round(revenue * (1 - commissionPct / 100)), currency)}
          label={`Net estimé (commission ${commissionPct} %)`}
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader
            title="Chiffre d'affaires sur 30 jours"
            action={
              <span className="text-[13px] font-semibold text-navy-900">{formatCurrency(revenue30, currency)}</span>
            }
          />
          {revenue30 > 0 ? (
            <Chart
              variant="bar"
              height={230}
              periodHeader="Jour"
              points={series}
              formatValue={(n) => formatCurrency(n, currency)}
              label="Chiffre d'affaires par jour sur les 30 derniers jours"
            />
          ) : (
            <EmptyState
              icon={<TrendingUp className="h-5 w-5" />}
              title="Aucune vente sur les 30 derniers jours"
              text="Le graphique se remplira automatiquement avec vos prochaines commandes."
            />
          )}
        </Card>
        <Card className="min-w-0">
          <CardHeader title="Produits les plus vendus" />
          {topProducts.length ? (
            <ol className="divide-y divide-ink-100">
              {topProducts.map((t, i) => (
                <li key={t.name} className="flex items-center gap-3 py-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold-50 text-[12.5px] font-bold text-gold-700">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-navy-900">{t.name}</span>
                  <span className="shrink-0 text-[12.5px] text-ink-600">
                    {t.qty} vendu{t.qty > 1 ? "s" : ""}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="Pas encore de ventes" />
          )}
        </Card>
      </div>
      {pendingOrders > 0 && (
        <Notice tone="info">
          {pendingOrders} commande{pendingOrders > 1 ? "s" : ""} en attente d'expédition.{" "}
          <button type="button" onClick={onGoOrders} className="font-semibold underline underline-offset-2">
            Traiter
          </button>
        </Notice>
      )}
    </>
  );
};
