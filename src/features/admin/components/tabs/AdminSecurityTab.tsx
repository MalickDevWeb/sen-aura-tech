import React, { useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { adminApi } from "@/services/api/endpoints/admin";
import { useSession } from "@/shared/shell/session";
import { Button, Card, PinInput } from "@/shared/ui";
import { SecurityFirewallPanel } from "../SecurityFirewallPanel";
import { UserSecurityTab } from "@/features/auth";
import { type AdminDashboardProps } from "../../types";

const onlyDigits = (value: string) => value.replace(/\D/g, "").slice(0, 4);

export const AdminConfirmationPinForm: React.FC = () => {
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!/^\d{4}$/.test(currentPin) || !/^\d{4}$/.test(newPin)) {
      setError("Les deux codes doivent contenir 4 chiffres.");
      return;
    }
    if (newPin !== confirmPin) {
      setError("Les codes de confirmation ne correspondent pas.");
      return;
    }
    setSaving(true);
    try {
      const result = await adminApi.updateConfirmationPin(currentPin, newPin);
      if (!result.ok) {
        setError(result.error || "Le PIN de confirmation n'a pas pu être modifié.");
        return;
      }
      setSuccess(result.data?.message || "PIN de confirmation modifié.");
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
    } catch {
      setError("Le service est momentanément indisponible. Réessayez.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card as="section" padding="lg">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
          <KeyRound className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-[16px] font-bold text-navy-900">PIN de confirmation des suppressions</h3>
          <p className="text-[13px] text-ink-600">Distinct du PIN utilisé pour se connecter.</p>
        </div>
      </div>
      <form onSubmit={submit} noValidate className="space-y-4">
        {error && (
          <p role="alert" className="rounded-xl bg-danger-500/10 px-4 py-3 text-sm text-navy-900">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="rounded-xl bg-success-500/10 px-4 py-3 text-sm text-navy-900">
            {success}
          </p>
        )}
        <PinInput
          label="PIN de connexion actuel"
          name="currentPin"
          required
          value={currentPin}
          onChange={(e) => setCurrentPin(onlyDigits(e.target.value))}
          maxLength={4}
          autoComplete="current-password"
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PinInput
            label="Nouveau PIN de confirmation"
            name="newPin"
            required
            value={newPin}
            onChange={(e) => setNewPin(onlyDigits(e.target.value))}
            maxLength={4}
            autoComplete="new-password"
          />
          <PinInput
            label="Confirmer le PIN"
            name="confirmPin"
            required
            value={confirmPin}
            onChange={(e) => setConfirmPin(onlyDigits(e.target.value))}
            maxLength={4}
            autoComplete="new-password"
          />
        </div>
        <Button type="submit" loading={saving}>
          Enregistrer le PIN de confirmation
        </Button>
      </form>
    </Card>
  );
};

export const AdminSecurityTab: React.FC<AdminDashboardProps> = () => {
  const session = useSession();
  return (
    <div className="space-y-6">
      <UserSecurityTab user={{ fullName: session.user.fullName, phone: session.user.phone }} />
      {session.role === "ADMIN" && !session.readOnly && <AdminConfirmationPinForm />}
      <Card>
        <div className="mb-3 flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-navy-700" />
          <h3 className="font-bold text-navy-900">Sécurité de la plateforme</h3>
        </div>
        <SecurityFirewallPanel />
      </Card>
    </div>
  );
};
