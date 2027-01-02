import React, { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { Button, Dialog, Input, PhoneInput, Select } from "@/shared/ui";
import { bootcampApplicationMessage, openExternal, supportWhatsAppLink } from "@/services/notifications";

const LEVELS = [
  { value: "Débutant", label: "Débutant passionné" },
  { value: "Intermédiaire", label: "Intermédiaire avec des bases" },
  { value: "Reconversion", label: "Reconversion professionnelle" },
];

export const BootcampApplicationDialog: React.FC<{
  track: string | null;
  onClose: () => void;
}> = ({ track, onClose }) => {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", experience: "Débutant" });

  useEffect(() => {
    if (track) setSent(false);
  }, [track]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    openExternal(supportWhatsAppLink(bootcampApplicationMessage({ track: track ?? "", ...form })));
    setSent(true);
  };

  return (
    <Dialog
      open={!!track}
      onClose={onClose}
      title={sent ? "Candidature envoyée" : "Candidature bootcamp"}
      description={sent ? undefined : (track ?? undefined)}
    >
      {sent ? (
        <div className="flex flex-col items-center py-2 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold-100 text-gold-700">
            <Users className="h-7 w-7" />
          </span>
          <p className="mt-3 text-[14px] text-ink-600">
            Votre dossier pour « {track} » a été transmis sur WhatsApp. Notre équipe pédagogique vous recontacte sous 24
            h pour le test d'admission.
          </p>
          <Button variant="primary" className="mt-5" onClick={onClose}>
            Fermer
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Input
            label="Nom et prénom"
            required
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            autoComplete="name"
          />
          <Input
            label="Email"
            type="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            autoComplete="email"
          />
          <PhoneInput
            label="Téléphone / WhatsApp"
            required
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
          />
          <Select
            label="Niveau actuel"
            options={LEVELS}
            value={form.experience}
            onChange={(event) => setForm({ ...form, experience: event.target.value })}
          />
          <Button type="submit" variant="primary" fullWidth size="lg">
            Envoyer ma candidature
          </Button>
          <p className="text-center text-[12.5px] text-ink-500">
            Votre candidature est envoyée à notre équipe via WhatsApp.
          </p>
        </form>
      )}
    </Dialog>
  );
};
