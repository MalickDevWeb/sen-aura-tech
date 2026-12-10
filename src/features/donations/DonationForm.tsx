"use client";

import React, { useState } from "react";
import { Heart } from "lucide-react";
import type { ShowcaseProgramItem } from "@/config/system-config";
import { formatCurrency } from "@/config/constants";
import { projectSlug } from "@/config/system-config/project-utils";
import { paymentsApi } from "@/services/api/endpoints/payments";
import type { PaymentDTO } from "@/services/api/contract/domains/payments.schemas";
import { PaymentStep } from "@/shared/components/payment";
import { Button, Card, Input, Notice, Select } from "@/shared/ui";
import { amountFCFA, email, personName, phoneSN, z } from "@/shared/validation";

const PRESETS = [5_000, 10_000, 25_000];
const donationFormSchema = z.object({
  amountFCFA: amountFCFA("Le montant du don", { min: 1 }),
  donorName: personName("Le nom"),
  phone: phoneSN(),
  email: email(),
});

interface DonationFormProps {
  projects: ShowcaseProgramItem[];
  selectedProject: string;
  onProjectChange: (slug: string) => void;
}

export const DonationForm: React.FC<DonationFormProps> = ({ projects, selectedProject, onProjectChange }) => {
  const [amount, setAmount] = useState("5000");
  const [donorName, setDonorName] = useState("");
  const [phone, setPhone] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [donationId, setDonationId] = useState<string | null>(null);
  const [payment, setPayment] = useState<PaymentDTO | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const clearDonationId = () => {
    setDonationId(null);
    setFormError(null);
  };

  const submitDonation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const validated = donationFormSchema.safeParse({
      amountFCFA: amount,
      donorName,
      phone,
      email: donorEmail,
    });
    if (!validated.success) {
      setFormError(validated.error.issues[0]?.message || "Vérifiez les informations saisies.");
      return;
    }

    const id = donationId ?? crypto.randomUUID();
    setDonationId(id);
    setSubmitting(true);
    setFormError(null);
    const result = await paymentsApi.createDonation({
      donationId: id,
      amountFCFA: validated.data.amountFCFA,
      donorName: validated.data.donorName,
      phone: validated.data.phone,
      email: validated.data.email,
      projectSlug: selectedProject || undefined,
    });
    setSubmitting(false);
    if (!result.ok || !result.data) {
      setFormError(result.error || "La création du don a échoué. Réessayez.");
      return;
    }
    setPayment(result.data.payment);
  };

  return (
    <Card padding="lg" className="mt-6">
      <h2 className="text-xl font-bold text-navy-900">Contribuer par Wave ou Orange Money</h2>
      <p className="mt-2 text-sm text-ink-600">
        Choisissez un montant suggéré ou saisissez le vôtre. Votre nom et vos coordonnées ne seront jamais publiés.
      </p>
      {payment ? (
        <div className="mt-6 space-y-4">
          <Notice tone="success" title="Votre don est enregistré">
            Référence {payment.reference} — {formatCurrency(payment.amountFCFA)}.
          </Notice>
          <PaymentStep
            purpose="DONATION"
            reference={payment.objectReference}
            amountFCFA={payment.amountFCFA}
            phone={payment.payerPhone}
          />
        </div>
      ) : (
        <form className="mt-6 space-y-4" onSubmit={(event) => void submitDonation(event)}>
          <div className="flex flex-wrap gap-2" aria-label="Montants suggérés">
            {PRESETS.map((value) => (
              <Button
                key={value}
                type="button"
                variant={amount === String(value) ? "secondary" : "outline"}
                onClick={() => {
                  setAmount(String(value));
                  clearDonationId();
                }}
              >
                {formatCurrency(value)}
              </Button>
            ))}
          </div>
          <Input
            label="Montant libre (FCFA)"
            type="number"
            min={1}
            step={1}
            required
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              clearDonationId();
            }}
          />
          <Input
            label="Nom complet"
            required
            value={donorName}
            onChange={(event) => {
              setDonorName(event.target.value);
              clearDonationId();
            }}
          />
          <Input
            label="Téléphone sénégalais"
            type="tel"
            placeholder="77 123 45 67"
            required
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              clearDonationId();
            }}
          />
          <Input
            label="E-mail (facultatif)"
            type="email"
            value={donorEmail}
            onChange={(event) => {
              setDonorEmail(event.target.value);
              clearDonationId();
            }}
          />
          <Select
            label="Affecter mon don (facultatif)"
            value={selectedProject}
            options={projects.map((item) => ({ value: projectSlug(item), label: item.title }))}
            onChange={(event) => {
              onProjectChange(event.target.value);
              clearDonationId();
            }}
            placeholder="Don général"
          />
          {formError && <Notice tone="error">{formError}</Notice>}
          <Button type="submit" fullWidth size="lg" loading={submitting} icon={<Heart className="h-4 w-4" />}>
            Enregistrer mon don
          </Button>
        </form>
      )}
    </Card>
  );
};
