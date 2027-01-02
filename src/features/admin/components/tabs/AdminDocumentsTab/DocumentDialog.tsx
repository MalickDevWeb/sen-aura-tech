import React, { useEffect, useState } from "react";
import { FileUp, Loader2 } from "lucide-react";
import type { AdminDocumentFolder, AdminDocumentItem } from "@/config/system-config";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { Button, Dialog, Input, Select, Textarea } from "@/shared/ui";

interface DocumentDialogProps {
  open: boolean;
  onClose: () => void;
  folders: AdminDocumentFolder[];
  defaultFolderId: string;
  initial: AdminDocumentItem | null;
  onSave: (doc: AdminDocumentItem) => void;
}

export const DocumentDialog: React.FC<DocumentDialogProps> = ({
  open,
  onClose,
  folders,
  defaultFolderId,
  initial,
  onSave,
}) => {
  const [title, setTitle] = useState("");
  const [folderId, setFolderId] = useState(defaultFolderId);
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [sizeBytes, setSizeBytes] = useState<number | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(initial?.title ?? "");
    setFolderId(initial?.folderId || defaultFolderId || folders[0]?.id || "");
    setDescription(initial?.description ?? "");
    setUrl(initial?.url ?? "");
    setFileName(initial?.fileName ?? "");
    setSizeBytes(initial?.sizeBytes);
    setError(null);
    setProgress("");
    setUploading(false);
  }, [open, initial, defaultFolderId, folders]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Seuls les fichiers PDF (.pdf) sont acceptés.");
      return;
    }
    setError(null);
    setUploading(true);
    setProgress("Envoi du PDF...");
    const res = await uploadToCloudinary(file, "sen_aura_tech_uploads", "auto", (pct, stage) => {
      setProgress(`${stage} (${pct}%)`);
    });
    setUploading(false);
    if (!res.success || !res.secure_url) {
      setError(res.message || "Échec du téléversement du PDF.");
      return;
    }
    setUrl(res.secure_url);
    setFileName(file.name);
    setSizeBytes(res.bytes || file.size);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " "));
    }
    setProgress("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Le titre du document est obligatoire.");
      return;
    }
    if (!url.trim()) {
      setError("Veuillez téléverser un fichier PDF ou saisir une URL.");
      return;
    }
    onSave({
      id: initial?.id ?? `doc-${Date.now()}`,
      folderId: folderId || folders[0]?.id || "general",
      title: title.trim(),
      description: description.trim() || undefined,
      fileName: fileName.trim() || `${title.trim()}.pdf`,
      url: url.trim(),
      sizeBytes,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={initial ? "Modifier le document" : "Ajouter un document PDF"}
      description="Le PDF est sauvegardé en ligne et classé dans le dossier choisi."
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-navy-900">Fichier PDF (max 20 Mo)</label>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-[13px] font-semibold text-navy-900 hover:border-gold-500 hover:bg-gold-50/40">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4 text-gold-600" />}
            <span>
              {uploading ? progress || "Téléversement..." : fileName ? `Remplacer (${fileName})` : "Choisir un PDF"}
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              disabled={uploading}
              onChange={handleFile}
            />
          </label>
        </div>

        <Input
          label="Titre du document"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex. Contrat prestation client"
        />

        <Select
          label="Dossier"
          value={folderId}
          onChange={(e) => setFolderId(e.target.value)}
          options={folders.map((f) => ({ value: f.id, label: f.name }))}
        />

        <Input label="URL du PDF" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />

        <Textarea
          label="Notes / description (optionnel)"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        {error && <p className="text-[12.5px] font-medium text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" variant="primary" disabled={uploading}>
            {initial ? "Enregistrer" : "Ajouter"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
