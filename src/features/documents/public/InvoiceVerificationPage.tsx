import React, { useCallback, useEffect, useRef, useState } from "react";
import { Search, ShieldCheck } from "lucide-react";
import { invoiceLookupSchema, type InvoiceVerificationDTO } from "@/services/api/contract/domains/documents";
import { documentsApi } from "@/services/api/endpoints/documents";
import { Button, Card, Container, Input, PageHero } from "@/shared/ui";
import { useSiteNav } from "@/shared/shell";
import { invoiceNumberFromPath, invoiceVerificationPath } from "@/shared/routes";
import { useValidatedForm } from "@/shared/validation";
import { InvoiceNotFound, VerifiedInvoiceCard } from "./InvoiceVerificationResult";

type Result =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "found"; verification: InvoiceVerificationDTO }
  | { state: "not-found"; numero: string; message: string }
  | { state: "error"; message: string };

/**
 * Vérification publique d'une facture : ouverte par le QR code / lien imprimé (`/factures/<numéro>/verification`,
 * ancien lien `?ref=`) ou par saisie du numéro. GET /api/v1/documents/factures/:numero/verification.
 */
export const InvoiceVerificationPage: React.FC = () => {
  const { navigate } = useSiteNav();
  const [numero, setNumero] = useState("");
  const [result, setResult] = useState<Result>({ state: "idle" });
  const formRef = useRef<HTMLFormElement>(null);
  const { errors, submit, clearError } = useValidatedForm(invoiceLookupSchema);

  const verify = useCallback(async (value: string) => {
    setResult({ state: "loading" });
    const res = await documentsApi.verifyInvoice(value);
    if (res.ok && res.data) setResult({ state: "found", verification: res.data.verification });
    else if (res.status === 404)
      setResult({
        state: "not-found",
        numero: value,
        message: `Aucune facture SEN AURA TECH ne porte le numéro ${value}. Ce document n'est pas authentique : signalez-le à notre équipe.`,
      });
    else setResult({ state: "error", message: res.error || "La vérification n'a pas pu aboutir. Réessayez." });
  }, []);

  // Numéro lu dans l'adresse (QR code) : vérification immédiate
  useEffect(() => {
    const fromUrl = invoiceNumberFromPath(window.location.pathname) || new URLSearchParams(window.location.search).get("ref");
    if (!fromUrl) return;
    setNumero(fromUrl.toUpperCase());
    const parsed = invoiceLookupSchema.safeParse({ numero: fromUrl });
    if (parsed.success) void verify(parsed.data.numero);
    else setResult({ state: "not-found", numero: fromUrl, message: "Ce numéro n'a pas le format d'une facture SEN AURA TECH (FAC-AAAA-NNNN)." });
  }, [verify]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submit({ numero }, (data) => {
      window.history.replaceState({}, "", invoiceVerificationPath(data.numero));
      return verify(data.numero);
    }, formRef.current);
  };

  return (
    <>
      <PageHero
        title="Vérifier une facture"
        subtitle="Contrôlez en un instant qu'une facture a bien été émise par SEN AURA TECH."
        image="/images/hero-dakar.webp"
        imageAlt="Dakar"
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "Vérification de facture" }]}
        onNavigate={navigate}
      />
      <Container className="max-w-[860px] space-y-5 py-10 lg:py-14">
        <Card className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-500">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[15.5px] font-bold text-navy-900">Numéro de la facture</h2>
              <p className="text-[13.5px] text-ink-600">
                Scannez le QR code imprimé sur la facture ou saisissez son numéro (ex. FAC-2026-0001).
              </p>
            </div>
          </div>
          <form ref={formRef} noValidate onSubmit={onSubmit} className="flex items-start gap-2">
            <Input
              id="verification-facture-numero"
              name="numero"
              aria-label="Numéro de la facture"
              value={numero}
              onChange={(e) => {
                setNumero(e.target.value.toUpperCase());
                clearError("numero");
              }}
              error={errors.numero}
              placeholder="FAC-AAAA-NNNN"
              className="flex-1"
              autoComplete="off"
            />
            <Button type="submit" loading={result.state === "loading"} icon={<Search className="h-4 w-4" />}>
              Vérifier
            </Button>
          </form>
        </Card>

        <div aria-live="polite">
          {result.state === "found" && <VerifiedInvoiceCard v={result.verification} />}
          {result.state === "not-found" && <InvoiceNotFound title="Facture introuvable" message={result.message} />}
          {result.state === "error" && <InvoiceNotFound title="Vérification impossible" message={result.message} />}
        </div>
      </Container>
    </>
  );
};
