/**
 * Sécurité du compte : changement du code PIN (ancien PIN + nouveau PIN confirmé),
 * vérifié par le serveur via SecurityPinService.updatePin.
 */
import React, { useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { SecurityPinService } from "../services/securityPinService";
import { validateWithZod } from "@/shared/utils/validationSchemas";
import { pinChangeFormSchema } from "@/services/api/contract/domains/auth.schemas";
import { Button, Card, PinInput } from "@/shared/ui";

interface UserSecurityTabProps {
  user: { fullName?: string; phone?: string };
  onPinUpdated?: () => void;
}

const onlyDigits = (v: string) => v.replace(/\D/g, "").slice(0, 4);

export function UserSecurityTab({ user, onPinUpdated }: UserSecurityTabProps) {
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmNewPin, setConfirmNewPin] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    const result = validateWithZod(pinChangeFormSchema, { oldPin, newPin, confirmNewPin });
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    if (!user.phone) {
      setError("Aucun numéro de téléphone n'est associé à votre compte.");
      return;
    }
    setSaving(true);
    try {
      const res = await SecurityPinService.updatePin(user.phone, oldPin, newPin);
      if (!res.success) {
        setError(res.error || "Le code PIN n'a pas pu être modifié.");
        return;
      }
      setSuccess("Votre code PIN a été modifié. Utilisez-le lors de votre prochaine connexion.");
      setOldPin("");
      setNewPin("");
      setConfirmNewPin("");
      onPinUpdated?.();
    } catch {
      setError("Le service est momentanément indisponible. Réessayez dans un instant.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-extrabold leading-tight text-navy-900 sm:text-[26px]">Sécurité du compte</h2>
        <p className="mt-1 text-[14px] text-ink-600">
          Modifiez le code PIN à 4 chiffres qui protège l'accès à votre espace.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <Card as="section" padding="lg" className="lg:col-span-2">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-[16px] font-bold text-navy-900">Changer mon code PIN</h3>
              {user.phone && <p className="text-[13px] text-ink-600">Compte {user.phone}</p>}
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-danger-500/30 bg-danger-500/10 px-4 py-3 text-[13.5px] text-navy-900"
              >
                {error}
              </p>
            )}
            {success && (
              <p
                role="status"
                className="rounded-xl border border-success-500/30 bg-success-500/10 px-4 py-3 text-[13.5px] text-navy-900"
              >
                {success}
              </p>
            )}
            <PinInput
              label="Code PIN actuel"
              name="oldPin"
              required
              value={oldPin}
              onChange={(e) => setOldPin(onlyDigits(e.target.value))}
              maxLength={4}
              error={errors.oldPin}
              placeholder="••••"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <PinInput
                label="Nouveau code PIN"
                name="newPin"
                required
                value={newPin}
                onChange={(e) => setNewPin(onlyDigits(e.target.value))}
                maxLength={4}
                autoComplete="new-password"
                error={errors.newPin}
                placeholder="••••"
              />
              <PinInput
                label="Confirmer le nouveau code"
                name="confirmNewPin"
                required
                value={confirmNewPin}
                onChange={(e) => setConfirmNewPin(onlyDigits(e.target.value))}
                maxLength={4}
                autoComplete="new-password"
                error={errors.confirmNewPin}
                placeholder="••••"
              />
            </div>
            <Button type="submit" loading={saving} className="w-full sm:w-auto">
              Enregistrer le nouveau code
            </Button>
          </form>
        </Card>

        <Card>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <h3 className="mt-3 text-[16px] font-bold text-navy-900">Conseils de sécurité</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13.5px] text-ink-600">
            <li>Évitez les suites simples (1234, 0000) et votre année de naissance.</li>
            <li>Ne communiquez jamais votre code, même à un agent SEN AURA TECH.</li>
            <li>Code oublié ? Contactez le support pour une réinitialisation.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
