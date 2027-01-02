import { request } from "../transport";
import { serviceBaseUrl } from "../contexts";
import { f, mapped, mapper, shape } from "../mappers/core";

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

const DOCUMENT_SHARE_PERMISSIONS: readonly DocumentSharePermission[] = ["READ_ONLY", "DOWNLOAD"];
const toAdminDocumentShare = mapper<AdminDocumentShare>({
  id: f.str(),
  token: f.str(),
  documentId: f.str(),
  title: f.str(),
  fileName: f.str(),
  permission: f.oneOf(DOCUMENT_SHARE_PERMISSIONS, "READ_ONLY"),
  expiresAt: f.orNull(f.optDate()),
  revoked: f.bool(),
  expired: f.bool(),
  createdBy: f.str(),
  createdAt: f.date(),
});
const toPublicDocumentShare = mapper<PublicDocumentShare>({
  token: f.str(),
  title: f.str(),
  fileName: f.str(),
  permission: f.oneOf(DOCUMENT_SHARE_PERMISSIONS, "READ_ONLY"),
  expiresAt: f.orNull(f.optDate()),
  createdAt: f.date(),
});

export const adminDocumentSharesApi = {
  list() {
    return mapped(
      request("GET", "/api/admin/document-shares"),
      shape({ success: f.bool(), shares: f.list(toAdminDocumentShare) }),
    );
  },
  create(body: CreateDocumentSharePayload) {
    return mapped(
      request("POST", "/api/admin/document-shares", { body }),
      shape({ success: f.bool(), share: f.obj(toAdminDocumentShare) }),
    );
  },
  revoke(id: string) {
    return mapped(
      request("DELETE", `/api/admin/document-shares/${encodeURIComponent(id)}`),
      shape({ success: f.bool(), id: f.str(), revoked: f.bool() }),
    );
  },
};

export const publicDocumentSharesApi = {
  get(token: string) {
    return mapped(
      request("GET", `/api/document-shares/${encodeURIComponent(token)}`),
      shape({ success: f.bool(), share: f.obj(toPublicDocumentShare) }),
    );
  },
  fileUrl(token: string, download = false): string {
    const path = `/api/document-shares/${encodeURIComponent(token)}/file`;
    const suffix = download ? "?download=1" : "";
    return `${serviceBaseUrl(path)}${path}${suffix}`;
  },
};
