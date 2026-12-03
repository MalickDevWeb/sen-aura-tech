import type React from "react";
import { useEffect, useRef, useState } from "react";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { prospectCreateSchema, prospectUpdateSchema } from "@/services/api/contract/domains/ambassadors.schemas";
import { useValidatedForm } from "@/shared/validation";
import { formatDate } from "@/shared/utils/format";
import { EMPTY, fromProspect } from "./form";
import type { Form } from "./form";

/** État, validation et envoi du formulaire prospect (création ou modification). */
export function useProspectForm(
  open: boolean,
  prospect: AmbassadorProspectDTO | null | undefined,
  onClose: () => void,
  onSuccess: (msg: string) => void,
) {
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

  return { formRef, isEdit, form, conflict, error, loading, errors, set, close, onSubmit };
}

export type ProspectFormState = ReturnType<typeof useProspectForm>;
