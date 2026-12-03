import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { partnersApi } from "@/services/api/endpoints/partners";
import {
  partnerPayoutRequestSchema,
  type PartnerDTO,
  type PartnerPayoutDTO,
  type PartnerProjectDTO,
  type PartnerStatsDTO,
} from "@/services/api/contract/domains/quotes";
import { useValidatedForm } from "@/shared/validation";
import { formatSenegalPhone, sanitizeSenegalPhoneInput } from "@/shared/utils/phoneValidator";

/** Données de l'espace partenaire (GET /api/partners/me…) et formulaire de demande de retrait. */
export function usePartnerSpace() {
  const [partner, setPartner] = useState<PartnerDTO | null>(null);
  const [stats, setStats] = useState<PartnerStatsDTO | null>(null);
  const [projects, setProjects] = useState<PartnerProjectDTO[]>([]);
  const [payouts, setPayouts] = useState<PartnerPayoutDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [form, setForm] = useState({ amountFCFA: "", method: "WAVE", phone: "" });
  const [sending, setSending] = useState(false);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(partnerPayoutRequestSchema);

  const load = useCallback(async () => {
    setLoading(true);
    const me = await partnersApi.me();
    if (!me.ok || !me.data) {
      setLoadError(me.status === 404 ? null : me.error);
      setPartner(null);
      setLoading(false);
      return;
    }
    setPartner(me.data.partner);
    setForm((f) => (f.phone ? f : { ...f, phone: formatSenegalPhone(me.data!.partner.phone) }));
    const [s, p, o] = await Promise.all([partnersApi.stats(), partnersApi.projects(), partnersApi.payouts()]);
    setStats(s.data?.stats ?? null);
    setProjects(p.data?.projects ?? []);
    setPayouts(o.data?.payouts ?? []);
    setLoadError([s, p, o].some((r) => !r.ok) ? "Certaines données n'ont pas pu être chargées." : null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = key === "phone" ? formatSenegalPhone(sanitizeSenegalPhoneInput(e.target.value)) : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    clearError(key);
  };

  const requestPayout = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    void submit(form, async (data) => {
      setSending(true);
      try {
        const res = await partnersApi.requestPayout(data);
        if (!res.ok) {
          setServerErrors((res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors);
          setNotice({ tone: "error", text: res.error || "La demande n'a pas pu être enregistrée." });
          return;
        }
        setNotice({
          tone: "success",
          text: `Demande ${res.data?.payout.id} enregistrée : versement après validation par notre équipe.`,
        });
        setForm((f) => ({ ...f, amountFCFA: "" }));
        await load();
      } finally {
        setSending(false);
      }
    });
  };

  return {
    partner,
    stats,
    projects,
    payouts,
    loading,
    loadError,
    notice,
    form,
    sending,
    errors,
    set,
    requestPayout,
  };
}

export type PartnerSpaceState = ReturnType<typeof usePartnerSpace>;
