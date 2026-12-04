/** Moyens de paiement proposés (configurés par l'admin) : lus une fois, partagés par toutes les étapes de paiement. */
import { useEffect, useState } from "react";
import { paymentsApi } from "@/services/api/endpoints/payments";
import type { PaymentMethodPublicDTO } from "@/services/api/contract/domains/payments.schemas";

let cache: Promise<{ methods: PaymentMethodPublicDTO[]; error?: string }> | null = null;
/** Écrans affichés à prévenir quand la liste doit être relue (moyen désactivé entre-temps : 422 au paiement). */
const listeners = new Set<() => void>();

function load() {
  cache ??= paymentsApi.methods().then((res) => {
    if (!res.ok) cache = null; // nouvel essai au prochain affichage
    return res.ok && res.data
      ? { methods: res.data.methods }
      : { methods: [], error: res.error || "Moyens de paiement indisponibles." };
  });
  return cache;
}

export function usePaymentMethods() {
  const [state, setState] = useState<{ methods: PaymentMethodPublicDTO[]; loading: boolean; error?: string }>({
    methods: [],
    loading: true,
  });
  useEffect(() => {
    let alive = true;
    const read = () => void load().then((r) => alive && setState({ ...r, loading: false }));
    read();
    listeners.add(read);
    return () => {
      alive = false;
      listeners.delete(read);
    };
  }, []);
  return state;
}

/** À appeler après une modification par l'admin (ou un refus « moyen indisponible ») : les étapes affichées relisent la configuration. */
export function forgetPaymentMethods(): void {
  cache = null;
  listeners.forEach((read) => read());
}
