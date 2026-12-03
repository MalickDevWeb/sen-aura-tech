import React, { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Save, ShieldCheck } from "lucide-react";
import { Button, Dialog, Input, Select, Textarea } from "@/shared/ui";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { prospectCreateSchema, prospectUpdateSchema } from "@/services/api/contract/domains/ambassadors.schemas";
import { useValidatedForm } from "@/shared/validation";
import { PROSPECT_SECTORS } from "../../../constants/program";
import { formatDate } from "@/shared/utils/format";

interface AmbassadorAddProspectModalProps {
  open: boolean;
  /** Prospect à modifier (sinon : déclaration). */
  prospect?: AmbassadorProspectDTO | null;
  onClose: () => void;
  onSuccess: (msg: string) => void;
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
  notes: "",
};
type Form = typeof EMPTY;

const fromProspect = (p: AmbassadorProspectDTO): Form => ({
  companyName: p.companyName || "",
  contactName: p.contactName || "",
  phone: p.phone || "",
  email: p.email || "",
  sector: p.sector || "Entreprises",
  city: p.city || "",
  clientNeed: p.clientNeed || "",
  estimatedBudgetFCFA: p.estimatedBudgetFCFA ? String(p.estimatedBudgetFCFA) : "",
  notes: p.notes || "",
});

/**
 * Déclaration (POST /api/ambassadors/prospects, contrôle d'antériorité 409) ou modification (PUT /api/ambassadors/prospects/:id)
 * d'un prospect. Validation : prospectCreateSchema / prospectUpdateSchema, revalidés par le serveur.
 */
export const AmbassadorAddProspectModal: React.FC<AmbassadorAddProspectModalProps> = ({
  open,
  prospect,
  onClose,
  onSuccess,
}) => {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const isEdit = !!prospect;
  const [form, setForm] = useState<Form>(EMPTY);
  const [conflict, setConflict] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const createForm = useValidatedForm(prospectCreateSchema);
  const editForm = useValidatedForm(prospectUpdateSchema);
  const { errors, submit, clearError, setServerErrors } = isEdit ? editForm : createForm;

  useEffect(() => {
    if (!open) return;
    setForm(prospect ? fromProspect(prospect) : EMPTY);
    setConflict(null);
    setError(null);
    createForm.setServerErrors(null);
    editForm.setServerErrors(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, prospect]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    clearError(k);
  };

  const close = () => {
    setConflict(null);
    setError(null);
    onClose();
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflict(null);
    setError(null);
    const values = isEdit ? (({ companyName: _c, ...rest }) => rest)(form) : form;
    await submit(
      values,
      async (data) => {
        setLoading(true);
        const res = isEdit
          ? await ambassadorsApi.updateProspect(prospect!.id, data)
          : await ambassadorsApi.createProspect(data as never);
        setLoading(false);
        if (res.ok) {
          if (!isEdit) setForm(EMPTY);
          onSuccess(
            res.data?.message ||
              (isEdit ? "Prospect mis à jour." : `Prospect « ${form.companyName} » enregistré et protégé à votre nom.`),
          );
          return;
        }
        const body = res.data;
        if (res.status === 409 && body?.conflict) {
          setConflict(
            `${res.error}${body.registeredByAmbassador ? ` Déclaré par : ${body.registeredByAmbassador}` : ""}${body.registeredAt ? ` le ${formatDate(body.registeredAt)}` : ""}.`,
          );
        } else {
          if (body?.fieldErrors) setServerErrors(body.fieldErrors);
          setError(
            res.status === 0
              ? "Connexion au serveur impossible. Réessayez dans un instant."
              : res.error || "Le prospect n'a pas pu être enregistré.",
          );
        }
      },
      formRef.current,
    );
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      size="lg"
      title={isEdit ? "Modifier le prospect" : "Déclarer un prospect"}
      description={
        isEdit
          ? `${prospect!.id} · déclaré le ${formatDate(prospect!.createdAt) || "—"}`
          : "Le prospect est horodaté et attribué à votre matricule dès l'enregistrement."
      }
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="secondary"
            loading={loading}
            icon={isEdit ? <Save className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
          >
            {isEdit ? "Enregistrer" : "Enregistrer et protéger"}
          </Button>
        </>
      }
    >
      {(conflict || error) && (
        <p
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger-500/30 bg-danger-500/10 p-3.5 text-[13.5px] text-navy-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-500" aria-hidden="true" />
          <span>
            {conflict && <strong className="block">Prospect déjà attribué (règle du premier déclarant)</strong>}
            {conflict || error}
          </span>
        </p>
      )}
      <form id={formId} ref={formRef} noValidate onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            name="companyName"
            label="Entreprise"
            required
            value={form.companyName}
            onChange={set("companyName")}
            error={errors.companyName}
            disabled={isEdit}
            hint={isEdit ? "Corrigible uniquement par l'équipe SEN AURA TECH." : undefined}
            placeholder="Ex. Groupe Teranga Immobilier"
          />
          <Input
            name="contactName"
            label="Nom du contact"
            required
            value={form.contactName}
            onChange={set("contactName")}
            error={errors.contactName}
            placeholder="Ex. Cheikh Tall"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            name="phone"
            label="Téléphone / WhatsApp"
            type="tel"
            inputMode="tel"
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
            placeholder="contact@entreprise.sn"
            hint="Facultatif"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            name="sector"
            label="Secteur"
            required
            options={PROSPECT_SECTORS}
            value={form.sector}
            onChange={set("sector")}
            error={errors.sector}
          />
          <Input
            name="city"
            label="Ville"
            required
            value={form.city}
            onChange={set("city")}
            error={errors.city}
            placeholder="Dakar, Thiès, Mbour…"
          />
        </div>
        <Textarea
          name="clientNeed"
          label="Besoin du client"
          required
          rows={3}
          value={form.clientNeed}
          onChange={set("clientNeed")}
          error={errors.clientNeed}
          placeholder="Ex. Application de gestion de stocks + 4 caméras de surveillance."
        />
        <Input
          name="estimatedBudgetFCFA"
          label="Budget estimé (FCFA)"
          type="number"
          inputMode="numeric"
          min={0}
          step={50000}
          value={form.estimatedBudgetFCFA}
          onChange={set("estimatedBudgetFCFA")}
          error={errors.estimatedBudgetFCFA}
          placeholder="Ex. 1 500 000"
          hint="Facultatif — une estimation suffit."
        />
        <Textarea
          name="notes"
          label="Notes"
          rows={2}
          value={form.notes}
          onChange={set("notes")}
          error={errors.notes}
          hint="Facultatif — visibles par vous et l'équipe."
        />
      </form>
    </Dialog>
  );
};
