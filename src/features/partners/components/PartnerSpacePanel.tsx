import React, { useCallback, useEffect, useState } from "react";
import { Banknote, Briefcase, Clock, Wallet } from "lucide-react";
import { partnersApi } from "@/services/api/endpoints/partners";
import { PartnerBadgeCard } from "./PartnerBadgeCard";
import {
  PAYOUT_METHODS,
  partnerPayoutRequestSchema,
  type PartnerDTO,
  type PartnerPayoutDTO,
  type PartnerProjectDTO,
  type PartnerStatsDTO,
} from "@/services/api/contract/domains/quotes";
import { useValidatedForm } from "@/shared/validation";
import { formatSenegalPhone, sanitizeSenegalPhoneInput } from "@/shared/utils/phoneValidator";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  Notice,
  PhoneInput,
  PriceDisplay,
  Select,
  StatCard,
  StatusBadge,
} from "@/shared/ui";

const METHOD_LABEL: Record<(typeof PAYOUT_METHODS)[number], string> = {
  WAVE: "Wave",
  ORANGE_MONEY: "Orange Money",
  VIREMENT: "Virement bancaire",
};
const PROJECT_STATUS: Record<PartnerProjectDTO["status"], string> = {
  EN_COURS: "En cours",
  LIVRE: "Livré",
  PAYE: "Payé",
};
const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—";

/**
 * Espace partenaire : SES projets, commissions et retraits (cloisonné par le serveur).
 * À placer dans le tableau de bord d'un compte relié à une fiche partenaire (GET /api/partners/me).
 */
export type PartnerSection = "overview" | "badge" | "projects" | "payouts";

/**
 * `section` : partie affichée par l'Espace Partenaire (menu) ; sans valeur, tout est affiché sur une page.
 * `onNavigate` : liens « Voir tout » vers une autre section.
 */
export const PartnerSpacePanel: React.FC<{
  section?: PartnerSection;
  onNavigate?: (section: PartnerSection) => void;
}> = ({ section, onNavigate }) => {
  const show = (s: PartnerSection) => !section || section === s;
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

  if (loading && !partner)
    return <Card className="text-[14px] text-ink-500">Chargement de votre espace partenaire…</Card>;
  if (!partner) {
    return (
      <EmptyState
        icon={<Briefcase className="h-6 w-6" />}
        title="Aucun partenariat lié à ce compte"
        text={loadError || "Candidatez au programme SEN AURA PARTNERS depuis la page Partenaires."}
      />
    );
  }

  const pendingPayout = payouts.some((p) => p.status === "EN_ATTENTE");

  const projectList = section === "overview" ? projects.slice(0, 3) : projects;

  return (
    <div className="space-y-6">
      {show("overview") && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-eyebrow text-gold-700">
                Partenaire {partner.partnershipType}
              </p>
              <h2 className="text-[20px] font-extrabold text-navy-900">{partner.companyName}</h2>
              <p className="text-[13px] text-ink-500">
                {partner.contactName} · {partner.city} · réf. {partner.id}
              </p>
            </div>
            <StatusBadge status={partner.status} />
          </div>
        </Card>
      )}

      {loadError && <Notice tone="warning">{loadError}</Notice>}

      {show("badge") && (
        <Card>
          <CardHeader title="Mon badge partenaire" />
          <PartnerBadgeCard partner={partner} />
        </Card>
      )}

      {stats && (show("overview") || show("payouts")) && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={<Briefcase className="h-5 w-5" />}
            value={stats.projectsCount}
            label="Projets apportés"
            tone="navy"
          />
          <StatCard
            icon={<Banknote className="h-5 w-5" />}
            value={<PriceDisplay amountFcfa={stats.earnedCommissionFCFA} variant="amount" />}
            label="Commissions acquises"
            tone="success"
          />
          <StatCard
            icon={<Clock className="h-5 w-5" />}
            value={
              <PriceDisplay amountFcfa={stats.pendingCommissionFCFA + stats.forecastCommissionFCFA} variant="amount" />
            }
            label="À venir (livrés + en cours)"
            tone="info"
          />
          <StatCard
            icon={<Wallet className="h-5 w-5" />}
            value={<PriceDisplay amountFcfa={stats.availableFCFA} variant="amount" />}
            label="Disponible au retrait"
            tone="gold"
          />
        </div>
      )}

      {(show("projects") || section === "overview") && (
        <Card>
          <CardHeader
            title={section === "overview" ? "Projets récents" : "Mes projets"}
            action={
              section === "overview" && projects.length > 3 && onNavigate ? (
                <button
                  type="button"
                  onClick={() => onNavigate("projects")}
                  className="text-[13.5px] font-semibold text-navy-900 hover:text-gold-700"
                >
                  Voir tout →
                </button>
              ) : undefined
            }
          />
          {projects.length === 0 ? (
            <p className="text-[14px] text-ink-500">Aucun projet pour le moment.</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {projectList.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-navy-900">{p.title}</p>
                    <p className="text-[13px] text-ink-500">
                      {p.clientName} · {fmtDate(p.createdAt)} ·{" "}
                      <PriceDisplay amountFcfa={p.amountFCFA} variant="amount" />
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[13px] font-semibold text-navy-900">
                      Commission <PriceDisplay amountFcfa={p.commissionFCFA} variant="amount" />
                    </span>
                    <StatusBadge status={p.status} label={PROJECT_STATUS[p.status]} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {show("payouts") && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Demander un retrait" />
            <form onSubmit={requestPayout} noValidate className="space-y-4">
              <Input
                label="Montant (FCFA)"
                name="amountFCFA"
                type="number"
                inputMode="numeric"
                min={5000}
                step={5000}
                required
                value={form.amountFCFA}
                error={errors.amountFCFA}
                hint={
                  stats ? (
                    <>
                      Disponible : <PriceDisplay amountFcfa={stats.availableFCFA} variant="amount" />
                    </>
                  ) : undefined
                }
                onChange={set("amountFCFA")}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Moyen de paiement"
                  name="method"
                  value={form.method}
                  error={errors.method}
                  options={PAYOUT_METHODS.map((m) => ({ value: m, label: METHOD_LABEL[m] }))}
                  onChange={set("method")}
                />
                <PhoneInput
                  label="Numéro de réception"
                  name="phone"
                  required
                  value={form.phone}
                  error={errors.phone}
                  onChange={set("phone")}
                />
              </div>
              {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
              <Button type="submit" variant="secondary" loading={sending} disabled={pendingPayout}>
                {pendingPayout ? "Une demande est déjà en cours" : "Envoyer la demande"}
              </Button>
            </form>
          </Card>

          <Card>
            <CardHeader title="Mes retraits" />
            {payouts.length === 0 ? (
              <p className="text-[14px] text-ink-500">Aucun retrait demandé.</p>
            ) : (
              <ul className="divide-y divide-ink-100">
                {payouts.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-semibold text-navy-900">
                        <PriceDisplay amountFcfa={p.amountFCFA} variant="amount" />
                      </p>
                      <p className="text-[13px] text-ink-500">
                        {METHOD_LABEL[p.method]} · {fmtDate(p.requestedAt)}
                      </p>
                    </div>
                    <StatusBadge status={p.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
