import React from "react";
import { ExternalLink } from "lucide-react";
import type { AdminDocumentFolder, AdminDocumentItem } from "@/config/system-config";
import { Button, Dialog, Input } from "@/shared/ui";

interface FolderDialogProps {
  open: boolean;
  editing: AdminDocumentFolder | null;
  folderName: string;
  onChangeName: (name: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const FolderDialog: React.FC<FolderDialogProps> = ({
  open,
  editing,
  folderName,
  onChangeName,
  onClose,
  onSubmit,
}) => (
  <Dialog open={open} onClose={onClose} title={editing ? "Renommer le dossier" : "Nouveau dossier"}>
    <form onSubmit={onSubmit} className="space-y-4">
      <Input
        label="Nom du dossier"
        required
        value={folderName}
        onChange={(e) => onChangeName(e.target.value)}
        placeholder="Ex. 05 - Devis Clients"
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          Annuler
        </Button>
        <Button type="submit" variant="primary">
          {editing ? "Renommer" : "Créer"}
        </Button>
      </div>
    </form>
  </Dialog>
);

interface PreviewDialogProps {
  doc: AdminDocumentItem | null;
  onClose: () => void;
}

export const PreviewDialog: React.FC<PreviewDialogProps> = ({ doc, onClose }) => (
  <Dialog open={!!doc} onClose={onClose} title={doc?.title || "Lecture du document"} size="xl">
    {doc && (
      <div className="space-y-3">
        <div className="flex justify-end">
          <a
            href={doc.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12.5px] font-semibold text-navy-900 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Ouvrir dans un onglet
          </a>
        </div>
        <iframe title={doc.title} src={doc.url} className="h-[70vh] w-full rounded-xl border border-slate-200" />
      </div>
    )}
  </Dialog>
);
