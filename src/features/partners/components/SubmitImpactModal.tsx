import React, { useState } from "react";
import { useSystemConfig } from "@/config/system-config";
import { Button, Dialog, Input, PhoneInput, Textarea } from "@/shared/ui";
import { WhatsAppIcon } from "@/shared/components/SocialCommunityPills";
import { openExternal, whatsappLink } from "@/services/notifications";

const EMPTY = { assocName: "", contactName: "", phone: "", region: "", description: "" };

/**
 * Proposition d'un projet à impact social.
 * Aucun point d'API n'existe pour ces propositions : le formulaire prépare un message
 * WhatsApp vers le numéro officiel (configuration système) que l'utilisateur envoie lui-même.
 */
export const SubmitImpactModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { contacts } = useSystemConfig();
  const [form, setForm] = useState(EMPTY);
  const waNumber = (contacts.whatsapp || "").replace(/\D/g, "");

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = [
      "Proposition de projet à impact social — SEN AURA IMPACT",
      `Structure : ${form.assocName}`,
      `Contact : ${form.contactName} (+221 ${form.phone})`,
      form.region && `Région : ${form.region}`,
      `Besoin : ${form.description}`,
    ]
      .filter(Boolean)
      .join("\n");
    openExternal(whatsappLink(waNumber, text));
    setForm(EMPTY);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      title="Proposer un projet à impact"
      description="Suggérez une association, un groupement ou une école à accompagner. Votre proposition est envoyée à notre équipe par WhatsApp."
    >
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Nom de la structure"
          required
          value={form.assocName}
          onChange={set("assocName")}
          placeholder="Ex. Groupement des femmes de Saint-Louis"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Votre nom"
            required
            value={form.contactName}
            onChange={set("contactName")}
            autoComplete="name"
          />
          <PhoneInput label="Votre téléphone" required value={form.phone} onChange={set("phone")} />
        </div>
        <Input label="Région" hint="Facultatif" value={form.region} onChange={set("region")} placeholder="Ex. Thiès" />
        <Textarea
          label="Besoin numérique"
          required
          rows={4}
          value={form.description}
          onChange={set("description")}
          placeholder="Décrivez le problème à résoudre et les personnes concernées."
        />
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" variant="secondary" icon={<WhatsAppIcon className="h-4 w-4" />} disabled={!waNumber}>
            Envoyer via WhatsApp
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
