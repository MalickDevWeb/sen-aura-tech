/**
 * Pare-feu : IP surveillées / bloquées et réglages anti-intrusion
 * (`adminApi` : /api/admin/security/blocked-ips, /settings, /unblock).
 * Réglages validés avec `securitySettingsSchema` (même schéma que le serveur).
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Ban, Lock, RefreshCw, ShieldCheck, Unlock } from "lucide-react";
import { adminApi, fieldErrorsOf } from "@/services/api/endpoints/admin";
import {
  securitySettingsSchema,
  type BlockedIpDTO,
  type SecuritySettingsDTO,
} from "@/services/api/contract/domains/admin";
import { useValidatedForm } from "@/shared/validation";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  StatCard,
  DataTable,
  type DataTableColumn,
  useNotice,
} from "@/shared/ui";

type BlockedIp = BlockedIpDTO;
type SecuritySettings = SecuritySettingsDTO;

const remaining = (unlocksAt: string | null) => {
  if (!unlocksAt) return "—";
  const ms = new Date(unlocksAt).getTime() - Date.now();
  if (Number.isNaN(ms)) return "—";
  if (ms <= 0) return "Expiré";
  const mins = Math.ceil(ms / 60000);
  return `${mins} min`;
};

export const SecurityFirewallPanel: React.FC = () => {
  const [blockedIps, setBlockedIps] = useState<BlockedIp[]>([]);
  const [settings, setSettings] = useState<SecuritySettings | null>(null);
  const [edit, setEdit] = useState<{ maxAttempts: string; lockDurationMinutes: string }>({
    maxAttempts: "5",
    lockDurationMinutes: "15",
  });
  const formRef = useRef<HTMLFormElement>(null);
  const form = useValidatedForm(securitySettingsSchema);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [unblocking, setUnblocking] = useState<string | null>(null);
  const { notify, noticeEl } = useNotice();
  const fetchingRef = useRef(false);

  const fetchData = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setLoading(true);
    try {
      const [ips, conf] = await Promise.all([adminApi.listBlockedIps(), adminApi.getSecuritySettings()]);
      if (ips.ok) setBlockedIps(ips.data?.blockedIps || []);
      if (conf.ok && conf.data?.settings) {
        const saved = conf.data.settings;
        setSettings((prev) => {
          // Ne pas écraser une saisie en cours lors de l'actualisation automatique.
          if (!prev)
            setEdit({ maxAttempts: String(saved.maxAttempts), lockDurationMinutes: String(saved.lockDurationMinutes) });
          return saved;
        });
      }
      setLoadError(ips.ok && conf.ok ? null : ips.error || conf.error || "Service de sécurité indisponible.");
    } finally {
      fetchingRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void fetchData();
    }, 30000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void fetchData();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [fetchData]);

  const handleUnblock = async (ip: string) => {
    setUnblocking(ip);
    try {
      const r = await adminApi.unblockIp(ip);
      if (r.ok) {
        setBlockedIps((prev) => prev.filter((b) => b.ipAddress !== ip));
        notify("success", `Adresse ${ip} débloquée.`);
      } else notify("error", r.error || "Déblocage refusé.");
    } finally {
      setUnblocking(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await form.submit(
      edit,
      async (data) => {
        setSaving(true);
        try {
          const r = await adminApi.saveSecuritySettings(data);
          if (r.ok && r.data?.settings) {
            setSettings(r.data.settings);
            notify("success", "Réglages de sécurité enregistrés.");
          } else {
            form.setServerErrors(fieldErrorsOf(r));
            notify("error", r.error || "Enregistrement refusé.");
          }
        } finally {
          setSaving(false);
        }
      },
      formRef.current,
    );
  };

  const columns: DataTableColumn<BlockedIp>[] = [
    {
      key: "ip",
      header: "Adresse IP",
      primary: true,
      render: (b) => <span className="font-semibold text-navy-900">{b.ipAddress}</span>,
    },
    { key: "reason", header: "Motif", render: (b) => <span className="line-clamp-2">{b.reason || "—"}</span> },
    {
      key: "attempts",
      header: "Tentatives",
      render: (b) => (
        <Badge tone={settings && b.attempts >= settings.maxAttempts ? "danger" : "warning"}>{b.attempts} ×</Badge>
      ),
    },
    {
      key: "status",
      header: "Statut",
      render: (b) =>
        b.status === "BLOCKED" ? <Badge tone="danger">Bloquée</Badge> : <Badge tone="warning">Alerte</Badge>,
    },
    { key: "unlock", header: "Déblocage auto", className: "whitespace-nowrap", render: (b) => remaining(b.unlocksAt) },
  ];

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
