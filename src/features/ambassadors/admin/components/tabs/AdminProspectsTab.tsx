import React, { useMemo, useState } from "react";
import { Plus, ShieldCheck, Target, X } from "lucide-react";
import { Button, Card, EmptyState, SearchBar, Select, inputClass, DataTable, PriceDisplay } from "@/shared/ui";
import { AmbassadorProspectDTO } from "@/services/api/contracts";
import { PROSPECT_STATUSES } from "../../../constants/program";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import { formatDate } from "@/shared/utils/format";

interface AdminProspectsTabProps {
  prospects: AmbassadorProspectDTO[];
  isLoading: boolean;
  onCreate: () => void;
  onChangeStatus: (id: string, status: string) => void;
}

const norm = (s?: string) => (s || "").toLowerCase().replace(/\s+/g, "");

/** Pipeline des prospects du réseau : vérification d'antériorité, filtre, changement d'étape. */
export const AdminProspectsTab: React.FC<AdminProspectsTabProps> = ({
  prospects,
  isLoading,
  onCreate,
  onChangeStatus,
}) => {
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [check, setCheck] = useState("");
  const [checkResult, setCheckResult] = useState<{ found?: AmbassadorProspectDTO } | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return prospects
      .filter((p) => !status || p.status === status)
      .filter(
        (p) =>
          !q ||
          [p.companyName, p.contactName, p.phone, p.ambassadorName, p.ambassadorCode, p.sector, p.id].some((v) =>
            v?.toLowerCase().includes(q),
          ),
      )
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }, [prospects, status, query]);

  const runCheck = () => {
    const q = norm(check);
    if (!q) return;
    setCheckResult({
      found: prospects.find(
        (p) => norm(p.companyName).includes(q) || norm(p.phone).includes(q) || norm(p.contactName).includes(q),
      ),
    });
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-navy-100 bg-navy-50 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-500">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[15px] font-bold text-navy-900">Vérifier l'antériorité d'un prospect</p>
              <p className="text-[13px] text-ink-600">
                Un prospect reste attribué au premier ambassadeur qui l'a déclaré.
              </p>
            </div>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              runCheck();
            }}
          >
            <input
              aria-label="Entreprise, contact ou téléphone à vérifier"
              value={check}
              onChange={(e) => {
                setCheck(e.target.value);
                setCheckResult(null);
              }}
              placeholder="Entreprise ou téléphone…"
              className={`${inputClass} lg:w-64`}
            />
            <Button type="submit" className="shrink-0">
              Vérifier
            </Button>
          </form>
        </div>
        {checkResult && (
          <div
            role="status"
            className={`mt-4 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-[13.5px] text-navy-900 ${checkResult.found ? "border-danger-500/30 bg-white" : "border-success-500/30 bg-white"}`}
          >
            <span>
              {checkResult.found ? (
                <>
                  <strong>Déjà enregistré :</strong> {checkResult.found.companyName} est attribué à{" "}
                  <strong>{checkResult.found.ambassadorName || checkResult.found.ambassadorCode}</strong>
                  {checkResult.found.createdAt && <> depuis le {formatDate(checkResult.found.createdAt)}</>}.
                </>
              ) : (
                <>
                  <strong>Aucune antériorité :</strong> ce prospect est libre et peut être déclaré.
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => setCheckResult(null)}
              aria-label="Fermer le résultat"
              className="rounded-full p-1 text-ink-500 hover:bg-ink-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <Card>
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Select
              aria-label="Filtrer par étape"
              options={[
                { value: "", label: `Toutes les étapes (${prospects.length})` },
                ...PROSPECT_STATUSES.map((s) => ({
                  value: s.value,
                  label: `${s.label} (${prospects.filter((p) => p.status === s.value).length})`,
                })),
              ]}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="sm:w-60"
            />
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Client, ambassadeur, secteur…"
              className="sm:w-72"
            />
          </div>
          <Button variant="secondary" onClick={onCreate} icon={<Plus className="h-4 w-4" />} className="shrink-0">
            Nouveau prospect
          </Button>
        </div>

        <DataTable
          frame="inset"
          label="Prospects du réseau"
          rows={rows}
          rowKey={(p) => p.id}
          columns={[
            {
              key: "company",
              header: "Entreprise",
              render: (p) => (
                <div>
                  <p className="font-semibold text-navy-900">{p.companyName}</p>
                  <p className="text-[12.5px] text-ink-600">
                    {p.contactName} · {p.phone}
                  </p>
                </div>
              ),
            },
            {
              key: "amb",
              header: "Ambassadeur",
              render: (p) => (
                <div>
                  <p className="font-medium text-navy-900">{p.ambassadorName || "—"}</p>
                  <p className="text-[12px] text-ink-500">{p.ambassadorCode}</p>
                </div>
              ),
            },
            {
              key: "need",
              header: "Besoin",
              hideOnMobile: true,
              render: (p) => <span className="line-clamp-2 max-w-[16rem] text-ink-700">{p.clientNeed || "—"}</span>,
            },
            {
              key: "budget",
              header: "Budget estimé",
              align: "right",
              render: (p) => (
                <PriceDisplay variant="amount" amountFcfa={p.estimatedBudgetFCFA} className="whitespace-nowrap" />
              ),
            },
            {
              key: "status",
              header: "Étape",
              render: (p) => (
                <div className="flex flex-col items-end gap-1.5 md:items-start">
                  <AmbassadorStatusBadge status={p.status} />
                  <select
                    aria-label={`Changer l'étape de ${p.companyName}`}
                    value={p.status}
                    onChange={(e) => onChangeStatus(p.id, e.target.value)}
                    className="h-9 w-full min-w-0 max-w-[13rem] rounded-lg border border-ink-200 bg-surface px-2 text-[12.5px] text-navy-900 focus:border-navy-900 focus:outline-none"
                  >
                    {PROSPECT_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              ),
            },
          ]}
          empty={
            <EmptyState
              icon={<Target className="h-5 w-5" />}
              title={
                isLoading
                  ? "Chargement…"
                  : prospects.length
                    ? "Aucun prospect ne correspond"
                    : "Aucun prospect dans le réseau"
              }
              text={
                isLoading
                  ? undefined
                  : prospects.length
                    ? "Modifiez le filtre ou la recherche."
                    : "Les prospects déclarés par les ambassadeurs apparaîtront ici."
              }
            />
          }
        />
      </Card>
    </div>
  );
};
