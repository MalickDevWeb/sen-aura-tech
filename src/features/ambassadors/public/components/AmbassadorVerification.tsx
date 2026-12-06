import React, { useCallback, useEffect, useRef, useState } from "react";
import { Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button, Card, Input } from "@/shared/ui";
import { AMBASSADOR_LINK_PARAM } from "@/services/api/contract/domains/ambassadors";
import { ambassadorVerifySchema } from "@/services/api/contract/domains/ambassadors.schemas";
import { ambassadorsApi, rememberAmbassadorReferrer, type AmbassadorPublicCardDTO } from "@/services/api/endpoints/ambassadors";
import { useValidatedForm } from "@/shared/validation";
import { VerifiedAmbassadorCard } from "./VerifiedAmbassadorCard";

type Result =
  | { state: "idle" }
  | { state: "loading"; code: string }
  | { state: "found"; card: AmbassadorPublicCardDTO }
  | { state: "not-found"; code: string; message: string }
  | { state: "error"; code: string; message: string };

interface AmbassadorVerificationProps {
  onOpenQuoteModal?: () => void;
}

/**
 * Vérification anti-fraude d'un ambassadeur : ouverte par son QR code (`/ambassadeurs?amb=<MATRICULE>`) ou par saisie
 * du matricule. Un ambassadeur ACTIF vérifié est mémorisé comme parrain (« sat_referrer », 30 jours).
 */
export const AmbassadorVerification: React.FC<AmbassadorVerificationProps> = ({ onOpenQuoteModal }) => {
  const [result, setResult] = useState<Result>({ state: "idle" });
  const [matricule, setMatricule] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const { errors, submit, clearError } = useValidatedForm(ambassadorVerifySchema);

  const verify = useCallback(async (code: string) => {
    setResult({ state: "loading", code });
    const res = await ambassadorsApi.verify(code);
    if (res.ok && res.data?.ambassador) {
      const card = res.data.ambassador;
      if (card.active) rememberAmbassadorReferrer(card.matricule, card.fullName);
      setResult({ state: "found", card });
    } else if (res.status === 404) {
      setResult({ state: "not-found", code, message: res.error || "Ambassadeur introuvable." });
    } else {
      setResult({ state: "error", code, message: res.error || "La vérification n'a pas pu aboutir. Réessayez." });
    }
  }, []);

  // Lien / QR code : ?tab=ambassadeur&amb=<MATRICULE>
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get(AMBASSADOR_LINK_PARAM);
    if (!raw) return;
    const parsed = ambassadorVerifySchema.safeParse({ matricule: raw });
    if (!parsed.success) {
      setResult({ state: "not-found", code: raw.slice(0, 30), message: "Ce lien ne contient pas un matricule d'ambassadeur valide." });
    } else {
      setMatricule(parsed.data.matricule);
      void verify(parsed.data.matricule);
    }
    setTimeout(() => sectionRef.current?.scrollIntoView({ block: "start" }), 50);
  }, [verify]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submit({ matricule }, (data) => verify(data.matricule), formRef.current);
  };

  return (
    <section ref={sectionRef} aria-labelledby="amb-verify" className="scroll-mt-24 space-y-4">
      {result.state === "found" && <VerifiedAmbassadorCard card={result.card} onOpenQuoteModal={onOpenQuoteModal} />}
      {(result.state === "not-found" || result.state === "error") && (
        <div role="alert" className="flex items-start gap-3 rounded-[20px] border border-danger-500/40 bg-danger-500/10 p-5">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-danger-500" aria-hidden="true" />
          <div>
            <p className="text-[16px] font-bold text-navy-900">{result.state === "not-found" ? "Ambassadeur introuvable" : "Vérification impossible"}</p>
            <p className="mt-1 text-[14px] text-ink-700">
              {result.message} {result.state === "not-found" && `(${result.code}) Méfiez-vous de toute personne se présentant avec cette carte et signalez-la à notre équipe.`}
            </p>
          </div>
        </div>
      )}

      <Card className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-500">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="amb-verify" className="text-[15.5px] font-bold text-navy-900">
              Vérifier un ambassadeur
            </h2>
            <p className="text-[13.5px] text-ink-600">Scannez le QR code de sa carte ou saisissez son matricule (ex. SAT-AMB-0007).</p>
          </div>
        </div>
        <form ref={formRef} noValidate onSubmit={onSubmit} className="flex items-start gap-2 lg:w-[26rem]">
          <Input
            name="matricule"
            aria-label="Matricule de l'ambassadeur"
            value={matricule}
            onChange={(e) => {
              setMatricule(e.target.value.toUpperCase());
              clearError("matricule");
            }}
            error={errors.matricule}
            placeholder="SAT-AMB-0000"
            className="flex-1"
            autoComplete="off"
          />
          <Button type="submit" loading={result.state === "loading"} icon={<Search className="h-4 w-4" />} className="shrink-0">
            Vérifier
          </Button>
        </form>
      </Card>
    </section>
  );
};
