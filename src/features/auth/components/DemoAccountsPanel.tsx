/**
 * Mode démo uniquement : comptes de démonstration en un clic.
 * Le clic remplit le formulaire et passe par la connexion normale (téléphone + PIN → faux serveur).
 */
import React, { useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";
import { getDemoAccounts, type DemoAccount } from "@/services/api";

interface DemoAccountsPanelProps {
  onPick: (account: DemoAccount) => void;
  disabled?: boolean;
}

const formatPhone = (p: string) => `${p.slice(0, 2)} ${p.slice(2, 5)} ${p.slice(5, 7)} ${p.slice(7)}`;

/** Affichage des comptes de démonstration (défaut : oui, tant que le site est en test). */
const SHOW_DEMO_ACCOUNTS = process.env.NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS !== "false";

export const DemoAccountsPanel: React.FC<DemoAccountsPanelProps> = ({ onPick, disabled }) => {
  const [accounts, setAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    let alive = true;
    void getDemoAccounts().then((list) => alive && setAccounts(list));
    return () => {
      alive = false;
    };
  }, []);

  // NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS=false (variable Vercel) masque le panneau pour tous les visiteurs
  if (!SHOW_DEMO_ACCOUNTS || !accounts.length) return null;

  const renderGroup = (group: DemoAccount["group"]) => (
    <ul className="grid grid-cols-2 gap-2">
      {accounts
        .filter((a) => a.group === group)
        .map((a) => (
          <li key={a.phone}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(a)}
              title={`${a.fullName} — ${a.notes}`}
              className="flex h-full w-full flex-col items-start rounded-xl border border-ink-200 bg-white px-3 py-2 text-left transition-colors hover:border-navy-900 hover:bg-ink-50 disabled:cursor-wait disabled:opacity-60"
            >
              <span className="text-[13px] font-bold text-navy-900">{a.label}</span>
              <span className="text-[11.5px] text-ink-600">{a.fullName}</span>
              <span className="mt-1 text-[11.5px] tabular-nums text-ink-500">
                {formatPhone(a.phone)} · PIN <strong className="font-semibold text-navy-900">{a.pin}</strong>
              </span>
            </button>
          </li>
        ))}
    </ul>
  );

  return (
    <section
      aria-labelledby="demo-accounts-title"
      className="mt-6 rounded-2xl border border-dashed border-gold-300 bg-gold-50 p-4"
    >
      <h3 id="demo-accounts-title" className="flex items-center gap-2 text-[13.5px] font-bold text-navy-900">
        <FlaskConical className="h-4 w-4 text-gold-700" aria-hidden="true" />
        Comptes de démonstration
      </h3>
      <p className="mb-3 mt-1 text-[12.5px] text-ink-600">
        Mode démo : un clic connecte avec le numéro et le PIN indiqués et ouvre l'espace du rôle.
      </p>
      {renderGroup("principal")}
      {accounts.some((a) => a.group === "attente") && (
        <>
          <p className="mb-2 mt-3 text-[12px] font-semibold text-ink-600">
            Comptes en attente de validation (à valider depuis l'espace admin)
          </p>
          {renderGroup("attente")}
        </>
      )}
    </section>
  );
};
