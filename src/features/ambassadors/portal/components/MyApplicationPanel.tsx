import React, { useCallback, useEffect, useState } from "react";
import { ArrowRight, Send } from "lucide-react";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { sessionActions } from "@/shared/shell";
import { Button, Notice } from "@/shared/ui";
import { ApplicationStatusCard } from "@/shared/components/ApplicationStatusCard";
import { AmbassadorComplementModal } from "./modals/AmbassadorComplementModal";

type View = { kind: "valid"; code: string } | { kind: "status"; status: string; message: string };

const LABEL = "Candidature ambassadeur";

/**
 * Panneau « ma candidature ambassadeur » prêté à l'espace client (<ModulePanel id="ambassadeurs.ma-candidature" />).
 * GET /api/ambassadors/me : 200 = ambassadeur validé ; 404 + applicationStatus = candidature en cours, complément
 * demandé, refusée ou matricule suspendu ; 404 sans statut (aucune candidature) ou erreur : rien n'est affiché.
 */
export const MyAmbassadorApplicationPanel: React.FC = () => {
  const [view, setView] = useState<View | null>(null);
  const [complementOpen, setComplementOpen] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [opening, setOpening] = useState(false);

  const load = useCallback(async () => {
    const res = await ambassadorsApi.me();
    if (res.ok && res.data?.ambassador) return setView({ kind: "valid", code: res.data.ambassador.ambassadorCode });
    const status = res.status === 404 ? res.data?.applicationStatus : null;
    setView(status ? { kind: "status", status, message: res.error || "" } : null);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  if (!view) return null;

  const openSpace = async () => {
    setOpening(true);
    const ok = await sessionActions.switchProfile("AMBASSADOR");
    setOpening(false);
    if (!ok)
      setNotice({ tone: "error", text: "Votre espace ambassadeur n'est pas encore prêt. Réessayez dans un instant." });
  };

  const feedback = notice && (
    <Notice tone={notice.tone} onClose={() => setNotice(null)} className="mt-3">
      {notice.text}
    </Notice>
  );

  if (view.kind === "valid") {
    return (
      <ApplicationStatusCard
        tone="valid"
        label={LABEL}
        title="Vous êtes ambassadeur"
        action={
          <Button
            size="sm"
            fullWidth
            loading={opening}
            iconRight={<ArrowRight className="h-4 w-4" />}
            onClick={openSpace}
          >
            Ouvrir mon espace ambassadeur
          </Button>
        }
      >
        Matricule <strong className="text-navy-900">{view.code}</strong> : votre carte, votre lien de parrainage et vos
        gains sont dans votre espace.
        {feedback}
      </ApplicationStatusCard>
    );
  }

  const complement = view.status === "COMPLEMENT_DEMANDE";
  const pending = view.status === "EN_ATTENTE";
  return (
    <ApplicationStatusCard
      tone={complement ? "action" : pending ? "pending" : "closed"}
      label={LABEL}
      title={
        complement
          ? "Complément demandé"
          : pending
            ? "En cours d'étude"
            : view.status === "REFUSE"
              ? "Candidature non retenue"
              : "Matricule suspendu"
      }
      action={
        complement && (
          <Button
            size="sm"
            variant="secondary"
            fullWidth
            icon={<Send className="h-4 w-4" />}
            onClick={() => setComplementOpen(true)}
          >
            Envoyer le complément
          </Button>
        )
      }
    >
      {pending
        ? "L'équipe vous répond par WhatsApp et e-mail. Votre espace ambassadeur s'ouvrira dès la validation."
        : complement
          ? "L'équipe attend un complément d'information : envoyez-le pour que l'étude reprenne."
          : view.message}
      {feedback}
      <AmbassadorComplementModal
        open={complementOpen}
        onClose={() => setComplementOpen(false)}
        onSent={(message) => {
          setComplementOpen(false);
          setNotice({ tone: "success", text: message });
          void load();
        }}
        onStale={() => void load()}
      />
    </ApplicationStatusCard>
  );
};
