import React from "react";
import { Download, FileLock2, Loader2, Trash2 } from "lucide-react";
import type { AdminPrivateDocument } from "@/services/api/endpoints/adminPrivateDocuments";
import { Button, Card } from "@/shared/ui";

interface PrivateDocumentCardProps {
  document: AdminPrivateDocument;
  downloading: boolean;
  deleting: boolean;
  onDownload: () => void;
  onRemove: () => void;
}

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} Ko`
    : `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("fr-FR");
}

export const PrivateDocumentCard: React.FC<PrivateDocumentCardProps> = ({
  document,
  downloading,
  deleting,
  onDownload,
  onRemove,
}) => (
  <Card className="flex items-start gap-3">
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
        <Button variant="outline" size="sm" onClick={onDownload} disabled={downloading}>
          {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          Télécharger
        </Button>
        <Button variant="ghost" size="sm" onClick={onRemove} disabled={deleting}>
          {deleting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5 text-red-600" />
          )}
          Supprimer
        </Button>
      </div>
    </div>
  </Card>
);
