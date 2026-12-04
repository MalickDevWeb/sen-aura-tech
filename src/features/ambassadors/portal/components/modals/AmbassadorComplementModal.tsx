import React, { useEffect, useId, useRef, useState } from "react";
import { Send } from "lucide-react";
import { Button, Dialog, Input, Notice, Textarea } from "@/shared/ui";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { ambassadorComplementSchema } from "@/services/api/contract/domains/ambassadors.schemas";
import { useValidatedForm } from "@/shared/validation";

interface AmbassadorComplementModalProps {
  open: boolean;
  onClose: () => void;
  /** Complément accepté : message du serveur (la candidature est de nouveau EN_ATTENTE). */
  onSent: (message: string) => void;
  /** 409 : plus aucun complément demandé (candidature déjà traitée) → statut relu. */
  onStale: () => void;
}

const EMPTY = { complementMessage: "", experience: "", motivation: "", linkedinUrl: "", portfolioUrl: "", cvUrl: "" };
type Field = keyof typeof EMPTY;

const LINKS: { name: Field; label: string }[] = [
  { name: "linkedinUrl", label: "Lien LinkedIn" },
  { name: "portfolioUrl", label: "Lien du portfolio" },
  { name: "cvUrl", label: "Lien du CV" },
];

/**
 * « Envoyer le complément » (POST /api/v1/ambassadeurs/moi/candidature/complement) : le candidat répond à la demande
 * de l'équipe ; l'expérience, la motivation et les liens saisis remplacent ceux du dépôt.
 */
export const AmbassadorComplementModal: React.FC<AmbassadorComplementModalProps> = ({
  open,
  onClose,
  onSent,
  onStale,
}) => {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(ambassadorComplementSchema);

  useEffect(() => {
    if (!open) return;
    setValues(EMPTY);
    setError(null);
    setServerErrors(null);
  }, [open, setServerErrors]);

  const bind = (name: Field) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((v) => ({ ...v, [name]: e.target.value }));
      clearError(name);
    },
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    await submit(
      values,
      async (data) => {
        setLoading(true);
        const res = await ambassadorsApi.sendComplement(data);
        setLoading(false);
        if (res.ok) return onSent(res.data?.message || "Complément envoyé.");
        if (res.data?.fieldErrors) setServerErrors(res.data.fieldErrors);
        if (res.status === 409) onStale();
        setError(
          res.status === 0
            ? "Connexion au serveur impossible. Réessayez dans un instant."
            : res.error || "Le complément n'a pas pu être envoyé.",
        );
      },
      formRef.current,
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      title="Envoyer le complément"
      description="Répondez à la demande de l'équipe SEN AURA TECH : votre candidature retournera en cours d'étude."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form={formId} variant="secondary" loading={loading} icon={<Send className="h-4 w-4" />}>
            Envoyer le complément
          </Button>
        </>
      }
    >
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}
      <form id={formId} ref={formRef} noValidate onSubmit={onSubmit} className="space-y-4">
        <Textarea
          {...bind("complementMessage")}
          label="Votre réponse"
          required
          rows={5}
          maxLength={2000}
          hint="5 à 2000 caractères."
        />
        <Textarea
          {...bind("experience")}
          label="Expérience (facultatif)"
          rows={3}
          maxLength={3000}
          hint="Remplace celle de votre dépôt."
        />
        <Textarea
          {...bind("motivation")}
          label="Motivation (facultatif)"
          rows={3}
          maxLength={3000}
          hint="Remplace celle de votre dépôt."
        />
        {LINKS.map((l) => (
          <Input key={l.name} {...bind(l.name)} label={`${l.label} (facultatif)`} type="url" placeholder="https://…" />
        ))}
      </form>
    </Dialog>
  );
};
