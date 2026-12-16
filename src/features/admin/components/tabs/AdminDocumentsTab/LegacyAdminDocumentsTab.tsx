import React, { useMemo, useState } from "react";
import { FileText, FolderPlus, Plus } from "lucide-react";
import {
  saveSystemConfig,
  useSystemConfig,
  type AdminDocumentFolder,
  type AdminDocumentItem,
} from "@/config/system-config";
import { TabHeader } from "@/shared/components/workspace";
import { Button, EmptyState, useNotice } from "@/shared/ui";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { DocumentCard } from "./DocumentCard";
import { DocumentDialog } from "./DocumentDialog";
import { FolderDialog, PreviewDialog } from "./DocumentModals";
import { FolderBar } from "./FolderBar";
import { ShareDialog } from "./ShareDialog";

const ALL = "__all";

function slugifyFolder(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const LegacyAdminDocumentsTab: React.FC = () => {
  const config = useSystemConfig();
  const docsConfig = config.adminDocuments;
  const { notify, noticeEl } = useNotice();
  const { confirm, confirmDialog } = useAdminConfirm();

  const [activeFolder, setActiveFolder] = useState<string>(ALL);
  const [query, setQuery] = useState("");
  const [editingDoc, setEditingDoc] = useState<AdminDocumentItem | null>(null);
  const [docDialogOpen, setDocDialogOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<AdminDocumentItem | null>(null);
  const [shareDoc, setShareDoc] = useState<AdminDocumentItem | null>(null);
  const [folderDialog, setFolderDialog] = useState<{ open: boolean; editing: AdminDocumentFolder | null }>({
    open: false,
    editing: null,
  });
  const [folderName, setFolderName] = useState("");

  const persist = (folders: AdminDocumentFolder[], items: AdminDocumentItem[], message: string) => {
    saveSystemConfig({ ...config, adminDocuments: { folders, items } }, "Admin Documents");
    notify("success", message);
  };

  const folderMap = useMemo(() => new Map(docsConfig.folders.map((f) => [f.id, f.name])), [docsConfig.folders]);

  const visibleDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docsConfig.items.filter((d) => {
      if (activeFolder !== ALL && d.folderId !== activeFolder) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        (d.description || "").toLowerCase().includes(q)
      );
    });
  }, [docsConfig.items, activeFolder, query]);

  const handleSaveDoc = (doc: AdminDocumentItem) => {
    const exists = docsConfig.items.some((d) => d.id === doc.id);
    const next = exists ? docsConfig.items.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...docsConfig.items];
    persist(
      docsConfig.folders,
      next,
      exists ? `Document « ${doc.title} » mis à jour.` : `Document « ${doc.title} » ajouté.`,
    );
  };

  const handleDeleteDoc = (doc: AdminDocumentItem) => {
    confirm({
      title: "Supprimer ce document ?",
      message: `Le document « ${doc.title} » sera retiré de la bibliothèque admin.`,
      confirmLabel: "Supprimer",
      danger: true,
      onConfirm: () => {
        persist(
          docsConfig.folders,
          docsConfig.items.filter((d) => d.id !== doc.id),
          `Document « ${doc.title} » supprimé.`,
        );
      },
    });
  };

  const openFolderModal = (editing: AdminDocumentFolder | null) => {
    setFolderName(editing?.name ?? "");
    setFolderDialog({ open: true, editing });
  };

  const handleSaveFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = folderName.trim();
    if (!trimmed) return;
    if (folderDialog.editing) {
      const next = docsConfig.folders.map((f) => (f.id === folderDialog.editing!.id ? { ...f, name: trimmed } : f));
      persist(next, docsConfig.items, `Dossier renommé en « ${trimmed} ».`);
    } else {
      const base = slugifyFolder(trimmed) || "dossier";
      const id = docsConfig.folders.some((f) => f.id === base) ? `${base}-${Date.now()}` : base;
      persist([...docsConfig.folders, { id, name: trimmed }], docsConfig.items, `Dossier « ${trimmed} » créé.`);
      setActiveFolder(id);
    }
    setFolderDialog({ open: false, editing: null });
  };

  const handleDeleteFolder = (folder: AdminDocumentFolder) => {
    const count = docsConfig.items.filter((d) => d.folderId === folder.id).length;
    confirm({
      title: `Supprimer le dossier « ${folder.name} » ?`,
      message:
        count > 0
          ? `Ce dossier contient ${count} document(s) qui seront également retirés.`
          : "Ce dossier vide sera supprimé.",
      confirmLabel: "Supprimer",
      danger: true,
      onConfirm: () => {
        const nextFolders = docsConfig.folders.filter((f) => f.id !== folder.id);
        const nextItems = docsConfig.items.filter((d) => d.folderId !== folder.id);
        if (activeFolder === folder.id) setActiveFolder(ALL);
        persist(nextFolders, nextItems, `Dossier « ${folder.name} » supprimé.`);
      },
    });
  };

  return (
    <div className="space-y-5">
      <TabHeader
        title="Ancienne bibliothèque de documents"
        subtitle="Cette bibliothèque conserve des liens externes et des métadonnées dans la configuration du site ; elle n’est pas privée."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => openFolderModal(null)}>
              <FolderPlus className="h-4 w-4" /> Nouveau dossier
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingDoc(null);
                setDocDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Ajouter un PDF externe
            </Button>
          </div>
        }
      />
      {noticeEl}
      <FolderBar
        folders={docsConfig.folders}
        items={docsConfig.items}
        activeFolder={activeFolder}
        allKey={ALL}
        query={query}
        onSelectFolder={setActiveFolder}
        onQueryChange={setQuery}
        onRenameFolder={openFolderModal}
        onDeleteFolder={handleDeleteFolder}
      />
      {visibleDocs.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {visibleDocs.map((doc) => (
            <DocumentCard
              key={doc.id}
              doc={doc}
              folderName={folderMap.get(doc.folderId) || doc.folderId}
              onPreview={setPreviewDoc}
              onShare={setShareDoc}
              onEdit={(item) => {
                setEditingDoc(item);
                setDocDialogOpen(true);
              }}
              onDelete={handleDeleteDoc}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<FileText className="h-7 w-7" />}
          title="Aucun document dans ce dossier"
          text="Les documents ajoutés ici ne sont pas confidentiels. Utilisez le coffre privé pour les fichiers sensibles."
        />
      )}
      <DocumentDialog
        open={docDialogOpen}
        onClose={() => setDocDialogOpen(false)}
        folders={docsConfig.folders}
        defaultFolderId={activeFolder === ALL ? docsConfig.folders[0]?.id || "" : activeFolder}
        initial={editingDoc}
        onSave={handleSaveDoc}
      />
      <FolderDialog
        open={folderDialog.open}
        editing={folderDialog.editing}
        folderName={folderName}
        onChangeName={setFolderName}
        onClose={() => setFolderDialog({ open: false, editing: null })}
        onSubmit={handleSaveFolder}
      />
      <PreviewDialog doc={previewDoc} onClose={() => setPreviewDoc(null)} />
      <ShareDialog doc={shareDoc} onClose={() => setShareDoc(null)} />
      {confirmDialog}
    </div>
  );
};
