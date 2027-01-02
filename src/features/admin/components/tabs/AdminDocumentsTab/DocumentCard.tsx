import React from "react";
import { Download, Eye, FileText, Pencil, Share2, Trash2 } from "lucide-react";
import type { AdminDocumentItem } from "@/config/system-config";
import { Badge, Button, Card } from "@/shared/ui";

function formatSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

interface DocumentCardProps {
  doc: AdminDocumentItem;
  folderName: string;
  onPreview: (doc: AdminDocumentItem) => void;
  onShare: (doc: AdminDocumentItem) => void;
  onEdit: (doc: AdminDocumentItem) => void;
  onDelete: (doc: AdminDocumentItem) => void;
}

export const DocumentCard: React.FC<DocumentCardProps> = ({
  doc,
  folderName,
  onPreview,
  onShare,
  onEdit,
  onDelete,
}) => (
  <Card className="flex flex-col justify-between gap-3">
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
        <FileText className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-[14.5px] font-bold text-navy-900">{doc.title}</h3>
          <Badge tone="info">{folderName}</Badge>
        </div>
        <p className="mt-0.5 truncate text-[12px] text-ink-500">
          {doc.fileName}
          {doc.sizeBytes ? ` · ${formatSize(doc.sizeBytes)}` : ""}
        </p>
        {doc.description && <p className="mt-1.5 text-[12.5px] text-ink-600">{doc.description}</p>}
      </div>
    </div>
    <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5">
      <Button variant="secondary" size="sm" onClick={() => onPreview(doc)}>
        <Eye className="h-3.5 w-3.5" /> Lire
      </Button>
      <Button variant="outline" size="sm" onClick={() => onShare(doc)}>
        <Share2 className="h-3.5 w-3.5" /> Partager
      </Button>
      <a
        href={doc.url}
        download={doc.fileName}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[12.5px] font-semibold text-navy-900 hover:bg-slate-50"
      >
        <Download className="h-3.5 w-3.5" /> Télécharger
      </a>
      <Button variant="ghost" size="sm" onClick={() => onEdit(doc)}>
        <Pencil className="h-3.5 w-3.5" /> Modifier
      </Button>
      <Button variant="ghost" size="sm" onClick={() => onDelete(doc)}>
        <Trash2 className="h-3.5 w-3.5 text-red-600" /> Supprimer
      </Button>
    </div>
  </Card>
);
