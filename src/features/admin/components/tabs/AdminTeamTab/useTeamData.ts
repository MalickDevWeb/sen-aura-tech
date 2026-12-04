/** Équipe : chargement du catalogue des permissions, des rôles et des membres (equipeApi), avec rechargement. */
import { useCallback, useEffect, useState } from "react";
import { equipeApi } from "@/services/api/endpoints/equipe";
import type { TeamCatalogDTO, TeamMemberDTO, TeamRoleDTO } from "@/services/api/contract/domains/equipe";

export function useTeamData() {
  const [catalog, setCatalog] = useState<TeamCatalogDTO | null>(null);
  const [roles, setRoles] = useState<TeamRoleDTO[]>([]);
  const [members, setMembers] = useState<TeamMemberDTO[]>([]);
  const [showEnded, setShowEnded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const [cat, r, m] = await Promise.all([
      equipeApi.catalog(),
      equipeApi.listRoles(),
      equipeApi.listMembers(showEnded),
    ]);
    if (cat.ok && cat.data) setCatalog(cat.data);
    if (r.ok && r.data) setRoles(r.data.roles);
    if (m.ok && m.data) setMembers(m.data.members);
    setError(cat.ok && r.ok && m.ok ? null : cat.error || r.error || m.error || "Équipe indisponible.");
    setLoading(false);
  }, [showEnded]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { catalog, roles, members, loading, error, reload, showEnded, setShowEnded };
}

export type TeamData = ReturnType<typeof useTeamData>;
