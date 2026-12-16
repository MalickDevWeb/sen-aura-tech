import React from "react";
import { Pencil, Search, Trash2 } from "lucide-react";
import type { AdminDocumentFolder, AdminDocumentItem } from "@/config/system-config";
import { Button } from "@/shared/ui";

interface FolderBarProps {
  folders: AdminDocumentFolder[];
  items: AdminDocumentItem[];
  activeFolder: string;
  allKey: string;
  query: string;
  onSelectFolder: (id: string) => void;
  onQueryChange: (q: string) => void;
  onRenameFolder: (f: AdminDocumentFolder) => void;
  onDeleteFolder: (f: AdminDocumentFolder) => void;
}

export const FolderBar: React.FC<FolderBarProps> = ({
  folders,
  items,
  activeFolder,
  allKey,
  query,
  onSelectFolder,
  onQueryChange,
  onRenameFolder,
  onDeleteFolder,
}) => {
  const current = folders.find((f) => f.id === activeFolder) ?? null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectFolder(allKey)}
          className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition ${
            activeFolder === allKey ? "bg-navy-900 text-white" : "bg-slate-100 text-ink-700 hover:bg-slate-200"
          }`}
        >
          Tous ({items.length})
        </button>
        {folders.map((f) => {
          const count = items.filter((d) => d.folderId === f.id).length;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onSelectFolder(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition ${
                activeFolder === f.id ? "bg-navy-900 text-white" : "bg-slate-100 text-ink-700 hover:bg-slate-200"
              }`}
            >
              {f.name} ({count})
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Rechercher un document…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-[13.5px] text-navy-900 outline-none focus:border-navy-900"
          />
        </div>
        {current && (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => onRenameFolder(current)}>
              <Pencil className="h-3.5 w-3.5" /> Renommer le dossier
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onDeleteFolder(current)}>
              <Trash2 className="h-3.5 w-3.5 text-red-600" /> Supprimer le dossier
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
