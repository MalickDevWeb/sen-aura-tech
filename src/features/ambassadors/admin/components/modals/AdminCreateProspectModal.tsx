import React, { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import { Button, Dialog, Input, Select, Textarea } from "@/shared/ui";
import type { AmbassadorApplicationDTO } from "@/services/api/contracts";
import {
  adminProspectCreateSchema,
  type AdminProspectCreateInput,
} from "@/services/api/contract/domains/ambassadors.schemas";
import { useValidatedForm } from "@/shared/validation";
import { PROSPECT_SECTORS } from "../../../constants/program";
import type { AdminActionResult } from "../../types";

interface AdminCreateProspectModalProps {
  open: boolean;
  applications: AmbassadorApplicationDTO[];
  onClose: () => void;
  onConfirm: (body: AdminProspectCreateInput) => Promise<AdminActionResult>;
}

const EMPTY = {
  companyName: "",
  contactName: "",
  phone: "",
  email: "",
  sector: "Entreprises",
  city: "Dakar",
  clientNeed: "",
  estimatedBudgetFCFA: "",
  ambassadorCode: "",
};
type Form = typeof EMPTY;

/** Déclaration d'un prospect par l'administration, au nom d'un ambassadeur ACTIF (adminProspectCreateSchema). */
export const AdminCreateProspectModal: React.FC<AdminCreateProspectModalProps> = ({
  open,
  applications,
  onClose,
  onConfirm,
}) => {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const ambassadors = applications.filter((a) => a.status === "VALIDE" && a.ambassadorCode);
  const [form, setForm] = useState<Form>(EMPTY);
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(adminProspectCreateSchema);

  useEffect(() => {
    if (open) {
      setServerError(null);
      setServerErrors(null);
    }
  }, [open, setServerErrors]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    clearError(k);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    await submit(
      form,
      async (data) => {
        setLoading(true);
        const res = await onConfirm(data);
        setLoading(false);
        if (res.ok) return setForm(EMPTY);
        if (res.data?.fieldErrors) setServerErrors(res.data.fieldErrors);
        setServerError(res.error || "L'enregistrement a échoué.");
      },
      formRef.current,
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title="Déclarer un prospect"
      description="Le prospect est attribué à l'ambassadeur choisi, avec horodatage."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            loading={loading}
            disabled={!ambassadors.length}
            icon={<Plus className="h-4 w-4" />}
          >
            Enregistrer le prospect
          </Button>
        </>
      }
    >
      {(serverError || !ambassadors.length) && (
        <p
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger-500/30 bg-danger-500/10 p-3.5 text-[13.5px] text-navy-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-500" aria-hidden="true" />
          {serverError ||
            "Aucun ambassadeur actif : validez d'abord une candidature pour pouvoir lui attribuer un prospect."}
        </p>
      )}
      <form id={formId} ref={formRef} noValidate onSubmit={onSubmit} className="space-y-4">
        <Select
          name="ambassadorCode"
          label="Ambassadeur attribué"
          required
          placeholder="Choisir un ambassadeur"
          options={ambassadors.map((a) => ({ value: a.ambassadorCode!, label: `${a.fullName} (${a.ambassadorCode})` }))}
          value={form.ambassadorCode}
          onChange={set("ambassadorCode")}
          error={errors.ambassadorCode}
          disabled={!ambassadors.length}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            name="companyName"
            label="Entreprise"
            required
            value={form.companyName}
            onChange={set("companyName")}
            error={errors.companyName}
            placeholder="Ex. Hôtel Terrou-Bi"
          />
          <Input
            name="contactName"
            label="Contact"
            required
            value={form.contactName}
            onChange={set("contactName")}
            error={errors.contactName}
            placeholder="Ex. Ousmane Diop"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            name="phone"
            label="Téléphone"
            type="tel"
            required
            value={form.phone}
            onChange={set("phone")}
            error={errors.phone}
            placeholder="77 000 00 00"
          />
          <Input
            name="email"
            label="Email"
            type="email"
            value={form.email}
            onChange={set("email")}
            error={errors.email}
            hint="Facultatif"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            name="sector"
            label="Secteur"
            options={PROSPECT_SECTORS}
            value={form.sector}
            onChange={set("sector")}
            error={errors.sector}
          />
          <Input name="city" label="Ville" required value={form.city} onChange={set("city")} error={errors.city} />
          <Input
            name="estimatedBudgetFCFA"
            label="Budget estimé (FCFA)"
            type="number"
            min={0}
            step={50000}
            value={form.estimatedBudgetFCFA}
            onChange={set("estimatedBudgetFCFA")}
            error={errors.estimatedBudgetFCFA}
          />
        </div>
        <Textarea
          name="clientNeed"
          label="Besoin / solution visée"
          required
          rows={2}
          value={form.clientNeed}
          onChange={set("clientNeed")}
          error={errors.clientNeed}
          placeholder="Ex. Centrale solaire 30 kVA + vidéosurveillance IP"
        />
      </form>
    </Dialog>
  );
};
