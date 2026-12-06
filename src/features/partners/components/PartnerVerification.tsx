/**
 * Vérification publique d'un partenaire : ouverte par le QR code de son badge (/ecosysteme?partenaire=<ID>)
 * ou par saisie du numéro. Affiche une fiche publique (jamais de téléphone ni d'e-mail).
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { BadgeCheck, MapPin, Search, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { Badge, Button, Card, Input } from "@/shared/ui";
import {
  PARTNER_LINK_PARAM,
  partnerVerifySchema,
  type PartnerPublicCardDTO,
} from "@/services/api/contract/domains/quotes";
import { partnersApi } from "@/services/api/endpoints/partners";
import { useValidatedForm } from "@/shared/validation";
import { formatDate } from "@/shared/utils/format";

type Result =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "found"; card: PartnerPublicCardDTO }
  | { state: "not-found"; code: string; message: string }
  | { state: "error"; message: string };

export const VerifiedPartner: React.FC<{ card: PartnerPublicCardDTO }> = ({ card }) => (
  <div
    className={`overflow-hidden rounded-[20px] border ${card.active ? "border-success-500/40" : "border-danger-500/40"} bg-surface shadow-card`}
  >
    <div
      className={`flex items-center gap-2.5 py-3 pl-5 pr-12 text-[14px] font-bold ${card.active ? "bg-navy-900 text-on-strong" : "bg-danger-500/10 text-navy-900"}`}
    >
      {card.active ? (
        <BadgeCheck className="h-5 w-5 text-gold-500" aria-hidden="true" />
      ) : (
        <ShieldX className="h-5 w-5 text-danger-500" aria-hidden="true" />
      )}
      {card.active ? "Partenaire officiel SEN AURA TECH vérifié" : "Partenariat suspendu — badge non valable"}
    </div>
    <div className="p-5">
      <p className="text-[20px] font-extrabold text-navy-900">{card.companyName}</p>
      <p className="mt-0.5 text-[14px] text-ink-700">{card.contactName}</p>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[14px] text-ink-600">
        {card.city && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4 text-gold-600" aria-hidden="true" /> {card.city}
          </span>
        )}
        <Badge tone="navy">N° {card.partnerId}</Badge>
        {card.partnershipType && <Badge tone="neutral">{card.partnershipType}</Badge>}
        <Badge tone={card.active ? "success" : "danger"}>{card.active ? "Actif" : "Suspendu"}</Badge>
      </p>
      {card.sector && <p className="mt-2 text-[13.5px] text-ink-600">Secteur : {card.sector}</p>}
      {card.active && card.memberSince && (
        <p className="mt-1 text-[13px] text-ink-500">Partenaire depuis le {formatDate(card.memberSince)}</p>
      )}
      <p className="mt-3 text-[13.5px] leading-relaxed text-ink-700">
        {card.active
          ? "Cette entreprise est un partenaire officiel de SEN AURA TECH. Pour toute question, contactez directement nos équipes."
          : "Ce partenariat n'est plus actif : ne transmettez ni paiement ni information au nom de SEN AURA TECH, et contactez-nous."}
      </p>
    </div>
  </div>
);

export const PartnerVerification: React.FC = () => {
  const [result, setResult] = useState<Result>({ state: "idle" });
  const [partnerId, setPartnerId] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const { errors, submit, clearError } = useValidatedForm(partnerVerifySchema);

  const verify = useCallback(async (code: string) => {
    setResult({ state: "loading" });
    const res = await partnersApi.verify(code);
    if (res.ok && res.data?.partner) setResult({ state: "found", card: res.data.partner });
    else if (res.status === 404)
      setResult({ state: "not-found", code, message: res.error || "Partenaire introuvable." });
    else setResult({ state: "error", message: res.error || "La vérification n'a pas pu aboutir. Réessayez." });
  }, []);

  // QR code / lien : ?tab=ecosystem&partenaire=<ID>
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get(PARTNER_LINK_PARAM);
    if (!raw) return;
    const parsed = partnerVerifySchema.safeParse({ partnerId: raw });
    if (!parsed.success) {
      setResult({
        state: "not-found",
        code: raw.slice(0, 30),
        message: "Ce lien ne contient pas un numéro de partenaire valide.",
      });
    } else {
      setPartnerId(parsed.data.partnerId);
      void verify(parsed.data.partnerId);
    }
    setTimeout(() => sectionRef.current?.scrollIntoView({ block: "start" }), 80);
  }, [verify]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submit({ partnerId }, (data) => verify(data.partnerId), formRef.current);
  };

  return (
    <section ref={sectionRef} id="verifier-partenaire" aria-labelledby="partner-verify-title" className="scroll-mt-24">
      <Card padding="lg" className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
        <div>
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-gold-500">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 id="partner-verify-title" className="mt-4 text-[22px] font-extrabold text-navy-900">
            Vérifier un partenaire
          </h2>
          <p className="mt-1 text-[14.5px] text-ink-600">
            Scannez le QR code de son badge, ou saisissez le numéro inscrit dessus (ex. PART-001).
          </p>
          <form
            ref={formRef}
            onSubmit={onSubmit}
            noValidate
            className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-start"
          >
            <Input
              name="partnerId"
              label="Numéro de partenaire"
              className="flex-1 [&_label]:sr-only"
              placeholder="PART-001"
              value={partnerId}
              maxLength={30}
              autoComplete="off"
              error={errors.partnerId || undefined}
              onChange={(e) => {
                setPartnerId(e.target.value.toUpperCase());
                clearError("partnerId");
              }}
            />
            <Button
              type="submit"
              variant="primary"
              icon={<Search className="h-4 w-4" />}
              loading={result.state === "loading"}
              className="shrink-0"
            >
              Vérifier
            </Button>
          </form>
        </div>

        <div aria-live="polite">
          {result.state === "found" && <VerifiedPartner card={result.card} />}
          {(result.state === "not-found" || result.state === "error") && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-[20px] border border-danger-500/40 bg-danger-500/10 p-5"
            >
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-danger-500" aria-hidden="true" />
              <div>
                <p className="text-[16px] font-bold text-navy-900">
                  {result.state === "not-found" ? "Partenaire introuvable" : "Vérification impossible"}
                </p>
                <p className="mt-1 text-[14px] text-ink-700">
                  {result.message}{" "}
                  {result.state === "not-found" &&
                    `(${result.code}) Méfiez-vous de toute entreprise se présentant avec ce badge et signalez-la à notre équipe.`}
                </p>
              </div>
            </div>
          )}
          {(result.state === "idle" || result.state === "loading") && (
            <p className="rounded-[20px] border border-dashed border-ink-200 p-5 text-[14px] text-ink-500">
              Le résultat de la vérification s'affiche ici : nom de l'entreprise, ville, numéro et statut du
              partenariat.
            </p>
          )}
        </div>
      </Card>
    </section>
  );
};
