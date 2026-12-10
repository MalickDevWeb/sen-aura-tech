/** Pare-feu : chargement (actualisé toutes les 30 s), déblocage d'une IP et enregistrement des réglages. */
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { adminApi, fieldErrorsOf } from "@/services/api/endpoints/admin";
import {
  securitySettingsSchema,
  type BlockedIpDTO,
  type SecuritySettingsDTO,
} from "@/services/api/contract/domains/admin";
import { useValidatedForm } from "@/shared/validation";
import { useNotice } from "@/shared/ui";

type BlockedIp = BlockedIpDTO;
type SecuritySettings = SecuritySettingsDTO;

export function useFirewall() {
  const [blockedIps, setBlockedIps] = useState<BlockedIp[]>([]);
  const [settings, setSettings] = useState<SecuritySettings | null>(null);
  const [edit, setEdit] = useState<{ maxAttempts: string; lockDurationMinutes: string; purgeCoursesEnabled: boolean }>({
    maxAttempts: "5",
    lockDurationMinutes: "15",
    purgeCoursesEnabled: false,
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
            setEdit({
              maxAttempts: String(saved.maxAttempts),
              lockDurationMinutes: String(saved.lockDurationMinutes),
              purgeCoursesEnabled: saved.purgeCoursesEnabled,
            });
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

  return {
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
  };
}
