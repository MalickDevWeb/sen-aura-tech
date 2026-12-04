/** Barèmes datés : chargement de l'historique, portée choisie et état de chaque version (en vigueur, à venir, terminée). */
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ScaleVersionDTO } from "@/services/api/contract/domains/baremes.schemas";
import type { ScaleDefinition, ScopeOption } from "./types";

export type VersionState = "EN_VIGUEUR" | "A_VENIR" | "TERMINEE";

export function versionState(v: ScaleVersionDTO, now = Date.now()): VersionState {
  if (Date.parse(v.validFrom) > now) return "A_VENIR";
  return !v.validTo || now < Date.parse(v.validTo) ? "EN_VIGUEUR" : "TERMINEE";
}

export function useScaleVersions<V extends ScaleVersionDTO>(def: ScaleDefinition<V>) {
  const [all, setAll] = useState<V[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [picked, setScope] = useState<string | undefined>();

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await def.list();
    if (res.ok && res.data) {
      setAll(res.data.items);
      setError(null);
    } else setError(res.error || "Barème indisponible.");
    setLoading(false);
  }, [def]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const scopes = useMemo<ScopeOption[]>(() => {
    const o = def.scopes?.options;
    if (!o) return [];
    return typeof o === "function" ? o([...new Set(all.map((v) => def.scopes!.of(v)))]) : o;
  }, [all, def.scopes]);
  const scope = picked ?? scopes[0]?.id;

  const versions = useMemo(() => {
    const scoped = def.scopes && scope ? all.filter((v) => def.scopes!.of(v) === scope) : all;
    return scoped.slice().sort((a, b) => b.validFrom.localeCompare(a.validFrom));
  }, [all, def.scopes, scope]);

  const current = versions.find((v) => versionState(v) === "EN_VIGUEUR") ?? null;
  const upcoming = versions.filter((v) => versionState(v) === "A_VENIR");

  return { versions, current, upcoming, loading, error, reload, scopes, scope, setScope };
}
