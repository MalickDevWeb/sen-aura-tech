import type React from "react";
import { useCallback, useState } from "react";
import { ticketsApi } from "@/services/api/endpoints/tickets";
import { ticketCreateSchema } from "@/services/api/contract/domains/quotes";
import { useValidatedForm } from "@/shared/validation";
import { categoryOptions as optionsForCategories, useSystemConfig } from "@/config/system-config";

/** État et envoi du formulaire « Nouveau ticket » de l'onglet Messages & support. */
export const useTicketForm = (onTicketCreated?: () => void) => {
  const config = useSystemConfig();
  const [formOpen, setFormOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<string>(config.categories.support[0]?.label || "Autre demande");
  const categoryOptions = optionsForCategories(config.categories.support, category);
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const form = useValidatedForm(ticketCreateSchema);

  const closeForm = useCallback(() => setFormOpen(false), []);

  /** Nouveau ticket : validé par ticketCreateSchema (contrat support : formulaire ET serveur), puis POST /api/tickets. */
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const root = e.currentTarget;
    setFormError("");
    void form.submit(
      { subject, category, description },
      async (input) => {
        setSending(true);
        try {
          const res = await ticketsApi.create(input);
          if (!res.ok) {
            form.setServerErrors((res.data as any)?.fieldErrors);
            setFormError(res.error || "Votre demande n'a pas pu être envoyée.");
            return;
          }
          setSuccess(
            `Ticket ${res.data?.ticket?.id ?? ""} envoyé : notre équipe vous répond rapidement.`.replace("  ", " "),
          );
          setSubject("");
          setDescription("");
          setFormOpen(false);
          onTicketCreated?.();
        } finally {
          setSending(false);
        }
      },
      root,
    );
  };

  return {
    formOpen,
    setFormOpen,
    closeForm,
    subject,
    setSubject,
    category,
    categoryOptions,
    setCategory,
    description,
    setDescription,
    sending,
    formError,
    setFormError,
    success,
    form,
    submit,
  };
};

export type TicketFormState = ReturnType<typeof useTicketForm>;
