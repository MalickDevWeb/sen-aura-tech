import React, { useCallback, useEffect, useState } from "react";
import { Download, FileLock2, FileUp, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { adminPrivateDocumentsApi, type AdminPrivateDocument } from "@/services/api/endpoints/adminPrivateDocuments";
import { TabHeader } from "@/shared/components/workspace";
import { Button, Card, EmptyState, useNotice } from "@/shared/ui";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";

const PDF_LIMIT_BYTES = 10 * 1024 * 1024;
const PDF_SIGNATURE = "%PDF-";

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} Ko` : `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("fr-FR");
}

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
          Les fichiers de l’ancienne bibliothèque ne sont pas importés ici. Ne les considérez pas confidentiels
          tant qu’ils n’ont pas été déposés à nouveau dans ce coffre.
        </p>
      </Card>
      <Card>
        <h2 className="mb-3 text-[15px] font-bold text-navy-900">Déposer un PDF privé</h2>
        <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-[13px] font-semibold text-navy-900">
            Titre
            <input name="title" required maxLength={160} className="w-full rounded-xl border border-slate-300 px-3 py-2 font-normal" placeholder="Ex. Plan stratégique des 90 jours" />
          </label>
          <label className="space-y-1 text-[13px] font-semibold text-navy-900">
            Fichier PDF (10 Mo maximum)
            <input name="file" type="file" accept="application/pdf,.pdf" required className="w-full rounded-xl border border-slate-300 px-3 py-1.5 font-normal" />
          </label>
          <label className="space-y-1 text-[13px] font-semibold text-navy-900 md:col-span-2">
            Description (facultative)
            <textarea name="description" rows={2} maxLength={1000} className="w-full rounded-xl border border-slate-300 px-3 py-2 font-normal" placeholder="Notes internes" />
          </label>
          <div className="md:col-span-2">
            <Button type="submit" variant="primary" disabled={uploading}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
              {uploading ? "Dépôt sécurisé..." : "Déposer dans le coffre"}
            </Button>
          </div>
        </form>
      </Card>
      {loadError && (
        <Card className="border-red-200 bg-red-50">
          <p role="alert" className="text-[13px] text-red-700">{loadError}</p>
        </Card>
      )}
      {loading ? (
        <Card className="text-center text-[13px] text-ink-500">Chargement du coffre...</Card>
      ) : documents.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {documents.map((document) => (
            <Card key={document.id} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
                <FileLock2 className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[14px] font-bold text-navy-900">{document.title}</h3>
                <p className="mt-1 truncate text-[12px] text-ink-500">
                  {document.fileName} · {formatSize(document.sizeBytes)} · {formatDate(document.createdAt)}
                </p>
                {document.description && <p className="mt-2 text-[12.5px] text-ink-600">{document.description}</p>}
                <div className="mt-3 flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => void download(document)} disabled={downloadingId === document.id}>
                    {downloadingId === document.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                    Télécharger
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => remove(document)} disabled={deletingId === document.id}>
                    {deletingId === document.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5 text-red-600" />}
                    Supprimer
                  </Button>
                </div>
              </div>
            </Card>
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
