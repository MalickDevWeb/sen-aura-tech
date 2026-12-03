/** Bandeau « Voir comme » (admin qui consulte un espace en lecture seule). */
import React, { useEffect, useState } from "react";
import { Eye, LogOut, ShieldAlert } from "lucide-react";
import { Button } from "@/shared/ui";
import { eventBus } from "@/shared/state/event-bus";
import { store, READ_ONLY_MESSAGE, VIEW_AS_EVENTS, type ViewAsState } from "@/shared/state/store";

/* ---------------- Bandeau « Mode consultation » (Voir comme) ---------------- */

const ROLE_SPACE_LABELS: Record<string, string> = {
  CLIENT: "Espace Client",
  PROFESSIONAL: "Espace Prestataire Pro",
  VENDEUR: "Espace Vendeur",
  FORMATEUR: "Espace Formateur",
  AMBASSADOR: "Espace Ambassadeur",
};

/** État de la consultation en cours + dernier refus d'écriture (affiché 6 s). */
export function useViewAsBanner() {
  const [viewAs, setViewAs] = useState<ViewAsState | null>(store.viewAs);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [, tick] = useState(0);

  useEffect(() => {
    setViewAs(store.viewAs);
    const offChanged = eventBus.subscribe(VIEW_AS_EVENTS.CHANGED, (v) => setViewAs(v ?? null));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      if (!store.readOnlySession) return;
      setBlocked(READ_ONLY_MESSAGE);
      clearTimeout(timer);
      timer = setTimeout(() => setBlocked(null), 6000);
    };
    const offBlocked = eventBus.subscribe(VIEW_AS_EVENTS.BLOCKED, show);
    const onWindow = () => show();
    window.addEventListener("sat:read-only-blocked", onWindow);
    const clock = setInterval(() => tick((n) => n + 1), 30_000);
    return () => {
      offChanged();
      offBlocked();
      window.removeEventListener("sat:read-only-blocked", onWindow);
      clearTimeout(timer);
      clearInterval(clock);
    };
  }, []);

  return { viewAs, blocked, dismissBlocked: () => setBlocked(null) };
}

export const ViewAsBanner: React.FC<{ viewAs: ViewAsState; blocked: string | null; onDismissBlocked: () => void }> = ({
  viewAs,
  blocked,
  onDismissBlocked,
}) => {
  const [leaving, setLeaving] = useState(false);
  const minutes = Math.max(0, Math.ceil((Date.parse(viewAs.expiresAt) - Date.now()) / 60_000));
  const quit = async () => {
    setLeaving(true);
    try {
      await store.stopViewAs();
    } finally {
      setLeaving(false);
    }
  };
  return (
    <div className="border-b border-gold-500/50 bg-gold-100 text-navy-900">
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6 lg:px-8"
      >
        <Eye className="h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-[13px] leading-snug sm:text-[13.5px]">
          <strong className="font-bold">Mode consultation</strong> — vous voyez l'espace de{" "}
          <strong className="font-bold">{viewAs.targetName}</strong>{" "}
          <span className="whitespace-nowrap">(lecture seule)</span>
          <span className="hidden text-ink-600 sm:inline">
            {" "}
            · {ROLE_SPACE_LABELS[viewAs.targetRole] ?? viewAs.targetRole} · expire dans {minutes} min
          </span>
        </p>
        <Button size="sm" variant="primary" loading={leaving} onClick={quit} icon={<LogOut className="h-4 w-4" />}>
          Quitter
        </Button>
      </div>
      {blocked && (
        <div
          role="alert"
          className="flex items-center gap-2 border-t border-gold-500/40 bg-danger-500/10 px-4 py-2 text-[13px] font-semibold text-navy-900 sm:px-6 lg:px-8"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-danger-500" aria-hidden="true" />
          <span className="min-w-0 flex-1">{blocked}</span>
          <button
            type="button"
            onClick={onDismissBlocked}
            className="shrink-0 rounded-lg px-2 py-1 text-[12.5px] font-semibold text-navy-900 hover:bg-gold-50"
          >
            Fermer
          </button>
        </div>
      )}
    </div>
  );
};
