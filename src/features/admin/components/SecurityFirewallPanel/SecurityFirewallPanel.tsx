/**
 * Pare-feu : IP surveillées / bloquées et réglages anti-intrusion
 * (`adminApi` : /api/admin/security/blocked-ips, /settings, /unblock).
 * Réglages validés avec `securitySettingsSchema` (même schéma que le serveur).
 */
import React from "react";
import { AlertTriangle, Ban, Lock, RefreshCw, ShieldCheck, Unlock } from "lucide-react";
import { Button, Card, CardHeader, Input, StatCard, DataTable } from "@/shared/ui";
import { firewallColumns } from "./columns";
import { useFirewall } from "./useFirewall";
import { TestTrashCleanupCard } from "./TestTrashCleanupCard";

export const SecurityFirewallPanel: React.FC = () => {
  const {
    blockedIps,
    settings,
    edit,
    setEdit,
    formRef,
    form,
    loading,
    loadError,
    saving,
    unblocking,
    noticeEl,
    fetchData,
    handleUnblock,
    handleSave,
  } = useFirewall();
  const columns = firewallColumns(settings);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <StatCard
          icon={<Ban className="h-5 w-5" />}
          value={loadError ? "—" : blockedIps.filter((b) => b.status === "BLOCKED").length}
          label="IP bloquées"
        />
        <StatCard
          icon={<AlertTriangle className="h-5 w-5" />}
          value={loadError ? "—" : blockedIps.filter((b) => b.status === "WARNING").length}
          label="Alertes"
          tone="gold"
        />
        <StatCard
          icon={<Lock className="h-5 w-5" />}
          value={settings?.maxAttempts ?? "—"}
          label="Tentatives max."
          tone="info"
        />
      </div>

      {noticeEl}
      <TestTrashCleanupCard />
      {loadError && !loading && (
        <div
          className="flex flex-col items-start gap-3 rounded-2xl border border-danger-500/40 bg-danger-500/10 p-4 text-[13.5px] text-navy-900 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <span>Le service de sécurité ne répond pas : {loadError}</span>
          <Button size="sm" variant="outline" icon={<RefreshCw className="h-4 w-4" />} onClick={fetchData}>
            Réessayer
          </Button>
        </div>
      )}

      <Card padding="lg">
        <CardHeader title="Réglages anti-intrusion" />
        <form
          ref={formRef}
          noValidate
          onSubmit={handleSave}
          className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[1fr_1fr_auto]"
        >
          <Input
            name="maxAttempts"
            label="Tentatives avant blocage"
            type="number"
            inputMode="numeric"
            min={1}
            max={20}
            value={edit.maxAttempts}
            error={form.errors.maxAttempts || undefined}
            hint={settings ? `Valeur enregistrée : ${settings.maxAttempts} (1 à 20)` : "1 à 20"}
            onChange={(e) => {
              setEdit({ ...edit, maxAttempts: e.target.value });
              form.clearError("maxAttempts");
            }}
          />
          <Input
            name="lockDurationMinutes"
            label="Durée du blocage (minutes)"
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            value={edit.lockDurationMinutes}
            error={form.errors.lockDurationMinutes || undefined}
            hint={settings ? `Valeur enregistrée : ${settings.lockDurationMinutes} min (1 à 1 440)` : "1 à 1 440"}
            onChange={(e) => {
              setEdit({ ...edit, lockDurationMinutes: e.target.value });
              form.clearError("lockDurationMinutes");
            }}
          />
          <label className="flex items-start gap-3 rounded-xl border border-ink-200 p-3 text-sm text-navy-900 sm:col-span-2">
            <input
              name="purgeCoursesEnabled"
              type="checkbox"
              className="mt-1 h-4 w-4 accent-danger-600"
              checked={edit.purgeCoursesEnabled}
              onChange={(e) => setEdit({ ...edit, purgeCoursesEnabled: e.target.checked })}
            />
            <span>
              <span className="block font-semibold">Autoriser la purge définitive des formations sans références</span>
              <span className="mt-1 block text-ink-600">
                Désactivée par défaut. Même activée, l’API refuse toute formation avec inscription ou devoir lié. Les
                produits, partenaires, devis et dossiers ambassadeur restent protégés.
              </span>
            </span>
          </label>
          <Button type="submit" loading={saving} disabled={!!loadError} className="sm:mb-6">
            Enregistrer
          </Button>
        </form>
      </Card>

      <Card padding="lg">
        <CardHeader
          title={loadError ? "Adresses IP surveillées" : `Adresses IP surveillées (${blockedIps.length})`}
          action={
            <Button
              size="sm"
              variant="ghost"
              icon={<RefreshCw className="h-4 w-4" />}
              loading={loading}
              onClick={fetchData}
            >
              Actualiser
            </Button>
          }
        />
        <DataTable
          pageSize={10}
          label="Adresses IP surveillées"
          rows={blockedIps}
          loading={loading && !blockedIps.length}
          rowKey={(b) => b.ipAddress}
          columns={columns}
          searchText={(b) => `${b.ipAddress} ${b.reason}`}
          searchPlaceholder="Rechercher une adresse IP…"
          filters={[
            { id: "ALL", label: "Toutes" },
            { id: "BLOCKED", label: "Bloquées", match: (b) => b.status === "BLOCKED" },
            { id: "WARNING", label: "Alertes", match: (b) => b.status === "WARNING" },
          ]}
          actions={[
            {
              label: (b) => (unblocking === b.ipAddress ? "Déblocage…" : "Débloquer"),
              icon: <Unlock className="h-4 w-4" />,
              tone: "primary",
              disabled: (b) => unblocking === b.ipAddress,
              onClick: (b) => handleUnblock(b.ipAddress),
            },
          ]}
          empty={
            loadError
              ? {
                  icon: <AlertTriangle className="h-5 w-5" />,
                  title: "Liste indisponible",
                  text: "La liste des adresses surveillées n'a pas pu être chargée.",
                }
              : {
                  icon: <ShieldCheck className="h-5 w-5" />,
                  title: "Aucune adresse suspecte",
                  text: "Aucune tentative d'intrusion n'a été détectée.",
                }
          }
        />
      </Card>
    </div>
  );
};

export default SecurityFirewallPanel;
