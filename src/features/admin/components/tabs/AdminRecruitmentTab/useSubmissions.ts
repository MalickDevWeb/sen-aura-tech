/** Candidatures (admin) : liste filtrée et paginée par le serveur (recrutementApi.submissions), recherche différée. */
import { useCallback, useEffect, useState } from "react";
import { CV_PAGE_SIZE, type CvPurpose, type CvStatus } from "@/domains/contenu";
import { recrutementApi } from "@/services/api/endpoints/recrutement";
import type { CvSubmissionDTO, CvSubmissionPageDTO } from "@/services/api/contract/domains/recrutement";

const EMPTY: CvSubmissionPageDTO = { submissions: [], total: 0, page: 1, pageSize: CV_PAGE_SIZE };

export function useSubmissions(offerId: string | undefined) {
  const [purpose, setPurposeState] = useState<CvPurpose | undefined>();
  const [status, setStatusState] = useState<CvStatus | undefined>();
  const [search, setSearchState] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CvSubmissionPageDTO>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim().slice(0, 60)), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await recrutementApi.submissions({ q: q || undefined, purpose, status, offerId, page });
    if (res.ok && res.data) {
      setData(res.data);
      setError(null);
    } else setError(res.error || "Candidatures indisponibles.");
    setLoading(false);
  }, [q, purpose, status, offerId, page]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** Un filtre qui change ramène à la première page. */
  const resetting =
    <T>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  const replace = (row: CvSubmissionDTO) =>
    setData((d) => ({ ...d, submissions: d.submissions.map((c) => (c.id === row.id ? row : c)) }));
  const remove = (id: string) =>
    setData((d) => ({
      ...d,
      total: Math.max(0, d.total - (d.submissions.some((c) => c.id === id) ? 1 : 0)),
      submissions: d.submissions.filter((c) => c.id !== id),
    }));

  return {
    ...data,
    loading,
    error,
    reload,
    replace,
    remove,
    purpose,
    setPurpose: resetting(setPurposeState),
    status,
    setStatus: resetting(setStatusState),
    search,
    setSearch: resetting(setSearchState),
    setPage,
  };
}
