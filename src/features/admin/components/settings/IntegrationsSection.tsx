import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, Save, Trash2 } from "lucide-react";
import { integrationsApi } from "@/services/api/endpoints/integrations";
import { Badge, Button, Card, CardHeader, Input, Notice, Select } from "@/shared/ui";
import {
  INITIAL_INTEGRATION_VALUES,
  INTEGRATION_PROVIDERS,
  type IntegrationProvider,
  type IntegrationStatus,
  type ProviderId,
} from "./integrationProviders";
import { TestEmailCard } from "./TestEmailCard";
import { PaymentGatewayModeBar } from "./PaymentGatewayModeBar";

export const IntegrationsSection: React.FC = () => {
  const [status, setStatus] = useState<IntegrationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<ProviderId | null>(null);
  const [values, setValues] = useState(INITIAL_INTEGRATION_VALUES);

  const reload = useCallback(async () => {
    setLoading(true);
    const result = await integrationsApi.status();
    if (result.ok && result.data) {
      setStatus(result.data);
      setError(null);
    } else {
      setError(result.error || "État des intégrations indisponible.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = async (provider: IntegrationProvider) => {
    const fields = values[provider.id];
    if (provider.id === "cloudinary") {
      const configuration = {
        principal: { nom: fields.nom, cle_api: fields.cle_api, secret: fields.secret },
      };
      setBusy(provider.id);
      const result = await integrationsApi.save(provider.id, configuration);
      setBusy(null);
      if (!result.ok) return setError(result.error || "Configuration non enregistrée.");
    } else {
      const configuration = Object.fromEntries(Object.entries(fields).filter(([, value]) => value.trim().length > 0));
      setBusy(provider.id);
      const result = await integrationsApi.save(provider.id, configuration);
      setBusy(null);
      if (!result.ok) return setError(result.error || "Configuration non enregistrée.");
    }
    setValues((current) => ({
      ...current,
      [provider.id]: Object.fromEntries(
        Object.keys(fields).map((key) => [key, key === "environment" ? "sandbox" : ""]),
      ),
    }));
    await reload();
  };

  const remove = async (provider: ProviderId) => {
    if (!window.confirm("Supprimer cette configuration fournisseur ?")) return;
    setBusy(provider);
    const result = await integrationsApi.remove(provider);
    setBusy(null);
    if (!result.ok) return setError(result.error || "Configuration non supprimée.");
    await reload();
  };

  return (
    <div className="space-y-4">
      {error && <Notice tone="error">{error}</Notice>}
      {status && !status.encryptionReady && (
        <Notice tone="warning" title="Chiffrement serveur non configuré">
          Ajoutez <code>INTEGRATIONS_MASTER_KEY</code> (clé base64 de 32 octets) aux secrets du déploiement. Les clés
          fournisseurs ne sont pas sauvegardées tant que cette clé maître manque.
        </Notice>
      )}
      <Notice tone="info" title="Protection des clés">
        Les secrets sont chiffrés avant stockage. Ils ne sont jamais relus dans cette page ; pour modifier une
        configuration, saisissez à nouveau toutes les clés requises. Le SMS n'est pas activé : aucun fournisseur SMS n'a
        encore été sélectionné.
      </Notice>
      {loading && <p className="text-[14px] text-ink-600">Chargement…</p>}
      <div className="grid gap-4 xl:grid-cols-2">
        {INTEGRATION_PROVIDERS.map((provider) => {
          const configured = status?.configuredProviders.includes(provider.id) ?? false;
          return (
            <Card key={provider.id} padding="lg">
              <CardHeader
                title={provider.label}
                action={
                  <Badge tone={configured ? "success" : "neutral"}>
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    {configured ? "Clés enregistrées" : "Non configuré"}
                  </Badge>
                }
              />
              <div className="grid gap-3">
                {provider.fields.map((field) =>
                  field.select ? (
                    <Select
                      key={field.key}
                      label={field.label}
                      name={`${provider.id}-${field.key}`}
                      value={values[provider.id][field.key]}
                      options={[
                        { value: "sandbox", label: "Sandbox" },
                        { value: "production", label: "Production" },
                      ]}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          [provider.id]: { ...current[provider.id], [field.key]: event.target.value },
                        }))
                      }
                    />
                  ) : (
                    <Input
                      key={field.key}
                      label={field.label}
                      type={field.secret ? "password" : "text"}
                      autoComplete="new-password"
                      value={values[provider.id][field.key]}
                      placeholder={configured ? "Saisir pour remplacer la valeur actuelle" : ""}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          [provider.id]: { ...current[provider.id], [field.key]: event.target.value },
                        }))
                      }
                    />
                  ),
                )}
              </div>
              {(provider.id === "wave" || provider.id === "orange_money") && (
                <PaymentGatewayModeBar operator={provider.id} keysConfigured={configured} />
              )}
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                {configured && (
                  <Button
                    variant="outline"
                    icon={<Trash2 className="h-4 w-4" />}
                    loading={busy === provider.id}
                    onClick={() => void remove(provider.id)}
                  >
                    Supprimer
                  </Button>
                )}
                <Button
                  icon={<Save className="h-4 w-4" />}
                  loading={busy === provider.id}
                  disabled={!status?.encryptionReady}
                  onClick={() => void save(provider)}
                >
                  Enregistrer
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <TestEmailCard />
    </div>
  );
};
