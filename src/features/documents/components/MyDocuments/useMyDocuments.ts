import { useCallback, useEffect, useState } from "react";
import type { MyDocumentDTO } from "@/services/api/contract/domains/documents";
import { documentsApi } from "@/services/api/endpoints/documents";

/** Documents du compte connecté (GET /api/v1/documents/documents) : factures, certificats, PDF archivés. */
export function useMyDocuments() {
  const [documents, setDocuments] = useState<MyDocumentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await documentsApi.mine();
    if (res.ok && res.data) {
      setDocuments(res.data.documents);
      setError("");
    } else {
      setError(res.error || "Vos documents n'ont pas pu être chargés.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { documents, loading, error, reload };
}
