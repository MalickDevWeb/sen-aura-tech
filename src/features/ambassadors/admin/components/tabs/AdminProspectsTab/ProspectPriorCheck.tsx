import React, { useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { Button, inputClass } from "@/shared/ui";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";
import { formatDate } from "@/shared/utils/format";

const normalize = (value?: string) => (value || "").toLowerCase().replace(/\s+/g, "");

export const ProspectPriorCheck: React.FC<{ prospects: AmbassadorProspectDTO[] }> = ({ prospects }) => {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ found?: AmbassadorProspectDTO } | null>(null);

  const runCheck = () => {
    const search = normalize(query);
    if (!search) return;
    setResult({
      found: prospects.find(
        (prospect) =>
          normalize(prospect.companyName).includes(search) ||
          normalize(prospect.phone).includes(search) ||
          normalize(prospect.contactName).includes(search),
      ),
    });
  };

  return (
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
          onSubmit={(event) => {
            event.preventDefault();
            runCheck();
          }}
        >
          <input
            aria-label="Entreprise, contact ou téléphone à vérifier"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setResult(null);
            }}
            placeholder="Entreprise ou téléphone…"
            className={`${inputClass} lg:w-64`}
          />
          <Button type="submit" className="shrink-0">
            Vérifier
          </Button>
        </form>
      </div>
      {result && (
        <div
          role="status"
          className={`mt-4 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-[13.5px] text-navy-900 ${result.found ? "border-danger-500/30 bg-white" : "border-success-500/30 bg-white"}`}
        >
          <span>
            {result.found ? (
              <>
                <strong>Déjà enregistré :</strong> {result.found.companyName} est attribué à{" "}
                <strong>{result.found.ambassadorName || result.found.ambassadorCode}</strong>
                {result.found.createdAt && <> depuis le {formatDate(result.found.createdAt)}</>}.
              </>
            ) : (
              <>
                <strong>Aucune antériorité :</strong> ce prospect est libre et peut être déclaré.
              </>
            )}
          </span>
          <button
            type="button"
            onClick={() => setResult(null)}
            aria-label="Fermer le résultat"
            className="rounded-full p-1 text-ink-500 hover:bg-ink-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
