/**
 * Chargements propres à l'espace admin (via `@/services/api/endpoints/*`, jamais `fetch`) :
 *  - useAdminUsers    : comptes (GET /api/db/users), synchronisés avec la liste du tableau de bord ;
 *  - useAdminProfiles : profils professionnels + abonnements (/api/admin/profiles), statut et suppression ;
 *  - useAdminSpaces   : « Parcourir les espaces » (/api/admin/spaces) ;
 *  - useAuditLog      : journal d'audit du serveur (/api/admin/audit-log) ;
 *  - useApiHealth     : état réel de l'API (/api/health) et temps de réponse mesuré ;
 *  - useSupportTickets: tickets de support (/api/tickets).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { sessionData } from "@/shared/shell";
import { adminApi } from "@/services/api/endpoints/admin";
import { healthApi } from "@/services/api/endpoints/config";
import { IS_MOCK_API } from "@/services/api";
import { ticketsApi } from "@/services/api/endpoints/tickets";
import type {
  AdminProfileDTO,
  AdminUserDTO,
  AuditEntryDTO,
  SpaceEntryDTO,
} from "@/services/api/contract/domains/admin";

export type ProfileStatus = "ACTIVE" | "PENDING" | "SUSPENDED";
export type AdminProfile = AdminProfileDTO;

/** Ligne de la liste « Comptes & rôles » (forme attendue par les onglets admin). */
export interface AdminUserRow extends AdminUserDTO {
  name: string;
}

export const toUserRow = (u: AdminUserDTO): AdminUserRow => ({ ...u, name: u.fullName });

export function useAdminUsers(onLoaded?: (rows: AdminUserRow[]) => void) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await adminApi.listUsers();
    if (res.ok && Array.isArray(res.data?.users)) {
      const rows = res.data.users.map(toUserRow);
      setUsers(rows);
      onLoadedRef.current?.(rows);
      setError(null);
    } else setError(res.error || "Comptes indisponibles.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { users, setUsers, loading, error, reload };
}

export function useAdminProfiles() {
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await adminApi.listProfiles();
    if (res.ok && Array.isArray(res.data?.profiles)) {
      setProfiles(res.data.profiles);
      setError(null);
    } else setError(res.error || "Profils indisponibles.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** Renvoie un message d'erreur, ou null si la mise à jour est enregistrée (avec le compte mis à jour). */
  const setStatus = useCallback(
    async (id: string, status: ProfileStatus): Promise<{ error: string | null; user?: AdminUserDTO }> => {
      const res = await adminApi.setProfileStatus(id, status);
      if (!res.ok || !res.data?.profile) return { error: res.error || "Mise à jour refusée." };
      const updated = res.data.profile;
      setProfiles((list) => list.map((p) => (p.id === id ? updated : p)));
      return { error: null, user: res.data.user };
    },
    [],
  );

  const remove = useCallback(async (id: string): Promise<string | null> => {
    const res = await adminApi.deleteProfile(id);
    if (!res.ok) return res.error || "Suppression refusée.";
    setProfiles((list) => list.filter((p) => p.id !== id));
    return null;
  }, []);

  return { profiles, loading, error, reload, setStatus, remove };
}

export function useAdminSpaces() {
  const [spaces, setSpaces] = useState<SpaceEntryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await adminApi.listSpaces();
    if (res.ok && Array.isArray(res.data?.spaces)) {
      setSpaces(res.data.spaces);
      setError(null);
    } else setError(res.error || "Espaces indisponibles.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { spaces, loading, error, reload };
}

export function useAuditLog(limit = 200) {
  const [entries, setEntries] = useState<AuditEntryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await adminApi.auditLog({ limit });
    if (res.ok && Array.isArray(res.data?.entries)) {
      setEntries(res.data.entries);
      setError(null);
    } else setError(res.error || "Journal indisponible.");
    setLoading(false);
  }, [limit]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { entries, loading, error, reload };
}

export interface ApiHealth {
  state: "loading" | "up" | "down";
  latencyMs?: number;
  databaseConfigured?: boolean;
  /** « mock » : faux serveur du mode démo (données dans le navigateur, pas de base). */
  mode?: "mock" | "http";
  serverTime?: string;
  checkedAt?: number;
}

export function useApiHealth() {
  const [health, setHealth] = useState<ApiHealth>({ state: "loading" });

  const check = useCallback(async () => {
    setHealth((h) => ({ ...h, state: "loading" }));
    const started = performance.now();
    const res = await healthApi.get();
    const latencyMs = Math.round(performance.now() - started);
    setHealth(
      res.ok
        ? {
            state: "up",
            latencyMs,
            databaseConfigured: !!res.data?.databaseConfigured,
            // Mode connu du site lui-même (le serveur ne le renvoie pas)
            mode: IS_MOCK_API ? "mock" : "http",
            serverTime: res.data?.timestamp,
            checkedAt: Date.now(),
          }
        : { state: "down", latencyMs: res.status ? latencyMs : undefined, checkedAt: Date.now() },
    );
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  return { health, check };
}

export function useSupportTickets() {
  const [tickets, setTickets] = useState<any[]>(() => sessionData.tickets ?? []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await ticketsApi.list();
    if (res.ok && Array.isArray(res.data?.tickets)) {
      setTickets(res.data.tickets);
      setError(null);
    } else setError(res.error || "Tickets indisponibles.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** Remplace un ticket après une réponse / un changement de statut confirmé par le serveur. */
  const replace = useCallback(
    (ticket: any) => setTickets((list) => list.map((t) => (t.id === ticket.id ? ticket : t))),
    [],
  );

  return { tickets, loading, error, reload, replace };
}
