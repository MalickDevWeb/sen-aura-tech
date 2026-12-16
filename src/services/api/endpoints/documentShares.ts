import { request } from "../transport";
import { serviceBaseUrl } from "../contexts";

export type DocumentSharePermission = "READ_ONLY" | "DOWNLOAD";

export interface AdminDocumentShare {
  id: string;
  token: string;
  documentId: string;
  title: string;
  fileName: string;
  permission: DocumentSharePermission;
  expiresAt: string | null;
  revoked: boolean;
  expired: boolean;
  createdBy: string;
  createdAt: string;
}

export interface PublicDocumentShare {
  token: string;
  title: string;
  fileName: string;
  permission: DocumentSharePermission;
  expiresAt: string | null;
  createdAt: string;
}

export interface CreateDocumentSharePayload {
  documentId: string;
  title: string;
  fileName: string;
  url: string;
  permission: DocumentSharePermission;
  durationHours?: number | null;
  expiresAt?: string | null;
}

export const adminDocumentSharesApi = {
  list() {
    return request<{ success: boolean; shares: AdminDocumentShare[] }>("GET", "/api/admin/document-shares");
  },
  create(body: CreateDocumentSharePayload) {
    return request<{ success: boolean; share: AdminDocumentShare }>("POST", "/api/admin/document-shares", { body });
  },
  revoke(id: string) {
    return request<{ success: boolean; id: string; revoked: boolean }>(
      "DELETE",
      `/api/admin/document-shares/${encodeURIComponent(id)}`,
    );
  },
};

export const publicDocumentSharesApi = {
  get(token: string) {
    return request<{ success: boolean; share: PublicDocumentShare }>(
      "GET",
      `/api/document-shares/${encodeURIComponent(token)}`,
    );
  },
  fileUrl(token: string, download = false): string {
    const path = `/api/document-shares/${encodeURIComponent(token)}/file`;
    const suffix = download ? "?download=1" : "";
    return `${serviceBaseUrl(path)}${path}${suffix}`;
  },
};
