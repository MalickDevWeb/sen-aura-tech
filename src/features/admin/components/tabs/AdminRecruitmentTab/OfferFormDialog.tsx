/** Création (BROUILLON) ou modification d'une offre — recruitmentOfferSchema, même règle que le serveur. */
import React, { useState } from "react";
import { OFFER_TYPES, OFFER_TYPE_LABELS, WORK_MODES, WORK_MODE_LABELS, todayIso } from "@/domains/contenu";
import { recrutementApi } from "@/services/api/endpoints/recrutement";
import {
  recruitmentOfferSchema,
  type RecruitmentOfferDTO,
  type RecruitmentOfferInput,
} from "@/services/api/contract/domains/recrutement";
import { AdminImageField } from "@/features/admin/components/AdminImageField";
import { Button, Dialog, Input, Notice, Select, Textarea } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";

type Form = Required<{ [K in keyof RecruitmentOfferInput]: string }>;
const EMPTY: Form = {
  title: "",
  type: "",
  location: "",
  workMode: "",
  description: "",
  profile: "",
  deadline: "",
  imageUrl: "",
  applicationEmail: "",
};
const fromOffer = ({
  title,
  type,
  location,
  workMode,
  description,
  profile,
  deadline,
  imageUrl,
  applicationEmail,
}: RecruitmentOfferDTO): Form => ({
  title,
  type: type ?? "",
  location: location ?? "",
  workMode: workMode ?? "",
  description,
  profile: profile ?? "",
  deadline: deadline ?? "",
  imageUrl: imageUrl ?? "",
  applicationEmail: applicationEmail ?? "",
});
const TYPE_OPTIONS = OFFER_TYPES.map((v) => ({ value: v, label: OFFER_TYPE_LABELS[v] }));
const MODE_OPTIONS = WORK_MODES.map((v) => ({ value: v, label: WORK_MODE_LABELS[v] }));

interface Props {
  /** Offre à modifier ; null = création. */
  offer: RecruitmentOfferDTO | null;
  onClose: () => void;
  onSaved: (offer: RecruitmentOfferDTO, created: boolean) => void;
}

/** Monté à l'ouverture (clé = offre) : le formulaire part de l'offre ou d'un brouillon vide. */
export const OfferFormDialog: React.FC<Props> = ({ offer, onClose, onSaved }) => {
  const [form, setForm] = useState<Form>(offer ? fromOffer(offer) : EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(recruitmentOfferSchema);

  const field = (key: keyof Form) => ({
    name: key,
    value: form[key],
    error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      clearError(key);
    },
  });

  const save = () =>
    submit(form, async (data) => {
      setBusy(true);
      setError("");
      const res = offer ? await recrutementApi.updateOffer(offer.id, data) : await recrutementApi.createOffer(data);
      setBusy(false);
      if (!res.ok || !res.data) {
        setServerErrors(res.data?.fieldErrors);
        return setError(res.error || "Offre non enregistrée.");
      }
      onSaved(res.data.offer, !offer);
    });

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={offer ? `Modifier l'offre ${offer.id}` : "Nouvelle offre"}
      description={
        offer ? undefined : "L'offre est créée en brouillon : publiez-la ensuite pour l'ouvrir aux candidatures."
      }
      footer={
        <span className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Annuler
          </Button>
          <Button loading={busy} onClick={() => void save()}>
            {offer ? "Enregistrer" : "Créer le brouillon"}
          </Button>
        </span>
      }
    >
      <form className="space-y-4" noValidate onSubmit={(e) => (e.preventDefault(), void save())}>
        <Input
          label="Titre"
          required
          maxLength={120}
          placeholder="Ex. : Développeur·se full-stack"
          {...field("title")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Type (facultatif)" placeholder="Non précisé" options={TYPE_OPTIONS} {...field("type")} />
          <Select
            label="Mode de travail (facultatif)"
            placeholder="Non précisé"
            options={MODE_OPTIONS}
            {...field("workMode")}
          />
          <Input label="Lieu (facultatif)" maxLength={80} placeholder="Ex. : Dakar" {...field("location")} />
          <Input
            label="Date limite"
            type="date"
            min={todayIso()}
            hint="Facultative (dernier jour inclus)"
            {...field("deadline")}
          />
        </div>
        <AdminImageField
          name="imageUrl"
          label="Photo de l'offre (facultative)"
          hint="Sans photo, le site garde son visuel automatique."
          value={form.imageUrl}
          folder="sen_aura_tech_uploads"
          error={errors.imageUrl}
          onChange={(url) => {
            setForm((f) => ({ ...f, imageUrl: url }));
            clearError("imageUrl");
          }}
        />
        <Input
          label="E-mail pour recevoir les CV (facultatif)"
          type="email"
          hint="Renseignez-le pour une offre externe. Sans e-mail, les candidatures restent gérées sur le site."
          {...field("applicationEmail")}
        />
        <Textarea
          label="Description (missions, contexte)"
          required
          rows={5}
          maxLength={5000}
          {...field("description")}
        />
        <Textarea label="Profil recherché (facultatif)" rows={4} maxLength={3000} {...field("profile")} />
        {error && <Notice tone="error">{error}</Notice>}
      </form>
    </Dialog>
  );
};
