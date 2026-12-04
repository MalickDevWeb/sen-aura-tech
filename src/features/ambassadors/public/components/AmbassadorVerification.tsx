import React, { useCallback, useEffect, useRef, useState } from "react";
import { BadgeCheck, MapPin, Search, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { Badge, Button, Card, Input } from "@/shared/ui";
import { AMBASSADOR_LINK_PARAM } from "@/services/api/contract/domains/ambassadors";
import { ambassadorVerifySchema } from "@/services/api/contract/domains/ambassadors.schemas";
import { ambassadorsApi, rememberAmbassadorReferrer, type AmbassadorPublicCardDTO } from "@/services/api/endpoints/ambassadors";
import { useValidatedForm } from "@/shared/validation";
import { formatDate } from "@/shared/utils/format";

type Result =
  | { state: "idle" }
  | { state: "loading"; code: string }
  | { state: "found"; card: AmbassadorPublicCardDTO }
  | { state: "not-found"; code: string; message: string }
  | { state: "error"; code: string; message: string };

interface AmbassadorVerificationProps {
  onOpenQuoteModal?: () => void;
}

/** Carte publique : nom, photo/initiales, ville, matricule, statut. Jamais de téléphone ni d'email. */
const VerifiedCard: React.FC<{ card: AmbassadorPublicCardDTO; onOpenQuoteModal?: () => void }> = ({ card, onOpenQuoteModal }) => (
  <div className={`overflow-hidden rounded-[20px] border ${card.active ? "border-success-500/40" : "border-danger-500/40"} bg-surface shadow-card`}>
    <div className={`flex items-center gap-2.5 px-5 py-3 text-[14px] font-bold ${card.active ? "bg-navy-900 text-on-strong" : "bg-danger-500/10 text-navy-900"}`}>
      {card.active ? <BadgeCheck className="h-5 w-5 text-gold-500" aria-hidden="true" /> : <ShieldX className="h-5 w-5 text-danger-500" aria-hidden="true" />}
      {card.active ? "Ambassadeur officiel SEN AURA TECH vérifié" : "Ambassadeur inactif — carte non valable"}
    </div>
    <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
      {card.photoUrl ? (
        <img src={card.photoUrl} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-2 ring-gold-500" />
      ) : (
        <span aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-navy-900 font-display text-[28px] font-extrabold text-gold-500">
          {card.initials}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[20px] font-extrabold text-navy-900">{card.fullName}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-ink-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4 text-gold-600" aria-hidden="true" />
            {card.city}
          </span>
          <Badge tone="navy">Matricule {card.matricule}</Badge>
          <Badge tone={card.active ? "success" : "danger"}>{card.active ? "Actif" : "Inactif"}</Badge>
        </p>
        {card.memberSince && card.active && <p className="mt-1 text-[13px] text-ink-500">Ambassadeur depuis le {formatDate(card.memberSince)}</p>}
        <p className="mt-3 text-[13.5px] leading-relaxed text-ink-700">
          {card.active
            ? `Vos demandes de devis faites pendant cette visite seront attribuées à ${card.fullName.split(" ")[0]}. Nos équipes vous recontactent directement.`
            : "Ce matricule a été désactivé : ne transmettez ni paiement ni information à cette personne au nom de SEN AURA TECH, et contactez-nous."}
        </p>
      </div>
      {card.active && onOpenQuoteModal && (
        <Button variant="secondary" onClick={onOpenQuoteModal} className="shrink-0">
          Demander un devis
        </Button>
      )}
    </div>
  </div>
);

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
      {result.state === "found" && <VerifiedCard card={result.card} onOpenQuoteModal={onOpenQuoteModal} />}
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
