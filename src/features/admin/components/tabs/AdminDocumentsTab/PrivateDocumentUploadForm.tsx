import React from "react";
import { FileUp, Loader2 } from "lucide-react";
import { Button, Card } from "@/shared/ui";

interface PrivateDocumentUploadFormProps {
  uploading: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void | Promise<void>;
}

export const PrivateDocumentUploadForm: React.FC<PrivateDocumentUploadFormProps> = ({ uploading, onSubmit }) => (
  <Card>
    <h2 className="mb-3 text-[15px] font-bold text-navy-900">Déposer un PDF privé</h2>
    <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-2">
      <label className="space-y-1 text-[13px] font-semibold text-navy-900">
        Titre
        <input
          name="title"
          required
          maxLength={160}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 font-normal"
          placeholder="Ex. Plan stratégique des 90 jours"
        />
      </label>
      <label className="space-y-1 text-[13px] font-semibold text-navy-900">
        Fichier PDF (10 Mo maximum)
        <input
          name="file"
          type="file"
          accept="application/pdf,.pdf"
          required
          className="w-full rounded-xl border border-slate-300 px-3 py-1.5 font-normal"
        />
      </label>
      <label className="space-y-1 text-[13px] font-semibold text-navy-900 md:col-span-2">
        Description (facultative)
        <textarea
          name="description"
          rows={2}
          maxLength={1000}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 font-normal"
          placeholder="Notes internes"
        />
      </label>
      <div className="md:col-span-2">
        <Button type="submit" variant="primary" disabled={uploading}>
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
          {uploading ? "Dépôt sécurisé..." : "Déposer dans le coffre"}
        </Button>
      </div>
    </form>
  </Card>
);
