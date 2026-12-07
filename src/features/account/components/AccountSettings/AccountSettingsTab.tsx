/**
 * « Mon compte » : même écran pour tous les rôles (client, prestataire, formateur, vendeur, ambassadeur, admin).
 * Le titulaire modifie son nom, son e-mail et sa région ; le téléphone et le code PIN ont leurs propres parcours.
 */
import React from "react";
import { KeyRound, Phone, UserCog } from "lucide-react";
import { Button, Card, IconTile, Input, Notice, Select } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { useAccountSettingsForm } from "./useAccountSettingsForm";
import { useSession } from "@/shared/shell/session";
import { AdminConfirmationPinForm } from "@/features/admin/components/tabs/AdminSecurityTab";

export const AccountSettingsTab: React.FC = () => {
  const f = useAccountSettingsForm();
  const session = useSession();
  return (
    <div className="space-y-5">
      <TabHeader
        title="Mon compte"
        subtitle="Vos informations personnelles : elles figurent sur vos devis, factures et échanges avec SEN AURA TECH."
      />

      {f.readOnly && (
        <Notice tone="warning">Mode consultation : lecture seule, aucune modification n'est possible.</Notice>
      )}

      {session.role === "ADMIN" && !f.readOnly && <AdminConfirmationPinForm />}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <Card as="section" padding="lg" className="lg:col-span-2">
          <div className="mb-5 flex items-center gap-3">
            <IconTile icon={UserCog} size="sm" />
            <h3 className="text-[16px] font-bold text-navy-900">Informations du compte</h3>
          </div>

          <form onSubmit={f.submit} noValidate className="space-y-4">
            {f.feedback && <Notice tone={f.feedback.tone}>{f.feedback.text}</Notice>}
            {f.errors._form && <Notice tone="error">{f.errors._form}</Notice>}
            <Input
              label="Nom et prénom"
              name="fullName"
              required
              autoComplete="name"
              value={f.fullName}
              onChange={(e) => f.setFullName(e.target.value)}
              error={f.errors.fullName}
              disabled={f.readOnly}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Adresse e-mail"
                name="email"
                type="email"
                autoComplete="email"
                value={f.email}
                onChange={(e) => f.setEmail(e.target.value)}
                error={f.errors.email}
                hint="Pour recevoir vos devis et factures."
                disabled={f.readOnly}
              />
              <Select
                label="Région"
                name="region"
                required
                value={f.region}
                onChange={(e) => f.setRegion(e.target.value)}
                options={f.regionOptions}
                error={f.errors.region}
                disabled={f.readOnly}
              />
            </div>
            <Button type="submit" loading={f.saving} disabled={f.readOnly || f.unchanged} className="w-full sm:w-auto">
              Enregistrer les modifications
            </Button>
          </form>
        </Card>

        <Card as="section">
          <IconTile icon={Phone} size="sm" />
          <h3 className="mt-3 text-[16px] font-bold text-navy-900">Téléphone de connexion</h3>
          <p className="mt-1 text-[15px] font-semibold text-navy-900">{f.user.phone || "—"}</p>
          <p className="mt-2 text-[13.5px] text-ink-600">
            Votre numéro sert à vous connecter : pour en changer, contactez le support SEN AURA TECH.
          </p>
          <div className="mt-4 flex items-start gap-2 border-t border-ink-100 pt-4 text-[13.5px] text-ink-600">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
            <p>Le PIN de connexion est géré dans l’espace « Sécurité du compte ».</p>
          </div>
        </Card>
      </div>
    </div>
  );
};
