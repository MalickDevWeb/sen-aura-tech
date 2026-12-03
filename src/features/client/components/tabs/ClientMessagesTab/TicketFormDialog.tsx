import React from "react";
import { Button, Dialog, Input, Notice, Select, Textarea } from "@/shared/ui";
import { CATEGORIES, type TicketFormState } from "./useTicketForm";

/** Fenêtre de création d'un ticket de support. */
export const TicketFormDialog: React.FC<{ state: TicketFormState }> = ({ state }) => {
  const { formOpen, closeForm, submit, formError, form, subject, setSubject, category, setCategory } = state;
  const { description, setDescription, sending } = state;
  return (
    <Dialog
      open={formOpen}
      onClose={closeForm}
      title="Nouveau ticket de support"
      description="Décrivez votre demande : la réponse apparaîtra dans cet onglet."
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {formError && <Notice tone="error">{formError}</Notice>}
        <Input
          label="Objet"
          name="subject"
          required
          value={subject}
          error={form.errors.subject}
          onChange={(e) => {
            setSubject(e.target.value);
            form.clearError("subject");
          }}
          maxLength={150}
          placeholder="Ex : Suivi de ma commande n° 1234"
        />
        <Select
          label="Catégorie"
          name="category"
          options={CATEGORIES}
          value={category}
          error={form.errors.category}
          onChange={(e) => {
            setCategory(e.target.value);
            form.clearError("category");
          }}
        />
        <Textarea
          label="Votre message"
          name="description"
          required
          rows={5}
          value={description}
          error={form.errors.description}
          onChange={(e) => {
            setDescription(e.target.value);
            form.clearError("description");
          }}
          maxLength={3000}
          placeholder="Expliquez votre besoin, avec les références utiles (devis, commande…)."
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={closeForm}>
            Annuler
          </Button>
          <Button type="submit" loading={sending}>
            Envoyer le ticket
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
