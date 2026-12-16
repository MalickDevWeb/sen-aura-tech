export interface AdminDocumentFolder {
  id: string;
  name: string;
}

export interface AdminDocumentItem {
  id: string;
  folderId: string;
  title: string;
  description?: string;
  fileName: string;
  url: string;
  sizeBytes?: number;
  updatedAt: string;
}

export interface AdminDocumentsConfig {
  folders: AdminDocumentFolder[];
  items: AdminDocumentItem[];
}
