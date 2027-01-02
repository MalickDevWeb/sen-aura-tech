import React, { useCallback, useEffect, useState } from "react";
import { FileLock2, RefreshCw } from "lucide-react";
import { adminPrivateDocumentsApi, type AdminPrivateDocument } from "@/services/api/endpoints/adminPrivateDocuments";
import { TabHeader } from "@/shared/components/workspace";
import { Button, Card, EmptyState, useNotice } from "@/shared/ui";
import { PrivateDocumentCard } from "./PrivateDocumentCard";
import { PrivateDocumentUploadForm } from "./PrivateDocumentUploadForm";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";

const PDF_LIMIT_BYTES = 10 * 1024 * 1024;
const PDF_SIGNATURE = "%PDF-";

export const PrivateAdminDocumentsTab: React.FC = () => {
  const [documents, setDocuments] = useState<AdminPrivateDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { notify, noticeEl } = useNotice();
  const { confirm, confirmDialog } = useAdminConfirm();

  const refresh = useCallback(async () => {
    setLoading(true);
    const result = await adminPrivateDocumentsApi.list();
    setLoading(false);
    if (!result.ok || !result.data) {
      setLoadError(result.error || "Impossible de charger le coffre privé.");
      return false;
    }
    setDocuments(result.data.documents);
    setLoadError(null);
    return true;
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    const title = String(data.get("title") || "").trim();
    const description = String(data.get("description") || "").trim();

    if (!(file instanceof File) || file.size === 0) {
      notify("error", "Choisissez un fichier PDF à déposer.");
      return;
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      notify("error", "Seuls les fichiers PDF sont acceptés.");
      return;
    }
    if (file.size > PDF_LIMIT_BYTES) {
      notify("error", "Le fichier ne doit pas dépasser 10 Mo.");
      return;
    }
    const signature = new TextDecoder().decode(await file.slice(0, PDF_SIGNATURE.length).arrayBuffer());
    if (signature !== PDF_SIGNATURE) {
      notify("error", "Le fichier choisi ne semble pas être un PDF valide.");
      return;
    }
    if (!title) {
      notify("error", "Le titre est obligatoire.");
      return;
    }

    setUploading(true);
    const result = await adminPrivateDocumentsApi.upload(file, title, description);
    setUploading(false);
    if (!result.ok || !result.data) {
      notify("error", result.error || "Le dépôt du document a échoué.");
      return;
    }
    form.reset();
    notify("success", `« ${result.data.document.title} » a été déposé dans le coffre privé.`);
    await refresh();
  };

  const download = async (document: AdminPrivateDocument) => {
    setDownloadingId(document.id);
    const result = await adminPrivateDocumentsApi.download(document);
    setDownloadingId(null);
    if (!result.ok || !result.data) {
      notify("error", result.error || "Le téléchargement a échoué.");
      return;
    }
    const url = URL.createObjectURL(result.data);
    const link = window.document.createElement("a");
    link.href = url;
    link.download = document.fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const remove = (document: AdminPrivateDocument) => {
    confirm({
      title: "Supprimer ce document ?",
      message: `« ${document.title} » sera supprimé définitivement du coffre privé.`,
      confirmLabel: "Supprimer",
      danger: true,
      onConfirm: async () => {
        setDeletingId(document.id);
        const result = await adminPrivateDocumentsApi.remove(document.id);
        setDeletingId(null);
        if (!result.ok) {
          notify("error", result.error || "La suppression a échoué.");
          return;
        }
        notify("success", `« ${document.title} » a été supprimé.`);
        await refresh();
      },
    });
  };

  return (
    <div className="space-y-5">
      <TabHeader
        title="Coffre privé de documents"
        subtitle="Les PDF sont stockés côté serveur et ne sont accessibles qu’avec une session administrateur."
        actions={
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Actualiser
          </Button>
        }
      />
      {noticeEl}
      <Card className="border-gold-200 bg-gold-50/60">
        <p className="text-[13px] leading-5 text-navy-900">
          Les fichiers de l’ancienne bibliothèque ne sont pas importés ici. Ne les considérez pas confidentiels tant
          qu’ils n’ont pas été déposés à nouveau dans ce coffre.
        </p>
      </Card>
      <PrivateDocumentUploadForm uploading={uploading} onSubmit={submit} />
      {loadError && (
        <Card className="border-red-200 bg-red-50">
          <p role="alert" className="text-[13px] text-red-700">
            {loadError}
          </p>
        </Card>
      )}
      {loading ? (
        <Card className="text-center text-[13px] text-ink-500">Chargement du coffre...</Card>
      ) : documents.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {documents.map((document) => (
            <PrivateDocumentCard
              key={document.id}
              document={document}
              downloading={downloadingId === document.id}
              deleting={deletingId === document.id}
              onDownload={() => void download(document)}
              onRemove={() => remove(document)}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<FileLock2 className="h-7 w-7" />}
          title="Le coffre est vide"
          text="Déposez ici les documents confidentiels de l’entreprise."
        />
      )}
      {confirmDialog}
    </div>
  );
};
