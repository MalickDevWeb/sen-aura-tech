import { request } from "../transport";
import { toApiResult, type ApiResult } from "../transport/types";
import { serviceBaseUrl } from "../contexts";
import { f, mapped, mapper, shape } from "../mappers/core";

const BASE_PATH = "/api/v1/documents/admin/coffre";

export interface AdminPrivateDocument {
  id: string;
  title: string;
  fileName: string;
  description: string | null;
  sizeBytes: number;
  createdAt: string;
}

interface DocumentResponse {
  success: boolean;
  document: AdminPrivateDocument;
}

const toAdminPrivateDocument = mapper<AdminPrivateDocument>({
  id: f.str(),
  title: f.str(),
  fileName: f.str(),
  description: f.orNull(f.optStr()),
  sizeBytes: f.num(),
  createdAt: f.date(),
});

async function responseJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}

async function rawRequest<T>(path: string, init: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`${serviceBaseUrl(path)}${path}`, {
      ...init,
      credentials: "include",
      cache: "no-store",
    });
    return toApiResult<T>(response.status, await responseJson(response));
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: "Le service ne répond pas. Vérifiez votre connexion puis réessayez.",
    };
  }
}

async function encodeBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const step = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += step) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + step, bytes.length)));
  }
  return btoa(binary);
}

export const adminPrivateDocumentsApi = {
  list() {
    return mapped(request("GET", BASE_PATH), shape({ success: f.bool(), documents: f.list(toAdminPrivateDocument) }));
  },

  async upload(file: File, title: string, description: string) {
    let encoded: string;
    try {
      encoded = await encodeBase64(file);
    } catch {
      return {
        ok: false,
        status: 0,
        data: null,
        error: "Impossible de lire ce fichier. Choisissez-le à nouveau puis réessayez.",
      } satisfies ApiResult<DocumentResponse>;
    }
    return rawRequest<DocumentResponse>(BASE_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        fileName: file.name,
        description: description || undefined,
        file: encoded,
      }),
    });
  },

  async download(document: AdminPrivateDocument): Promise<ApiResult<Blob>> {
    const path = `${BASE_PATH}/${encodeURIComponent(document.id)}`;
    try {
      const response = await fetch(`${serviceBaseUrl(path)}${path}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) return toApiResult<Blob>(response.status, await responseJson(response));
      return { ok: true, status: response.status, data: await response.blob(), error: null };
    } catch {
      return {
        ok: false,
        status: 0,
        data: null,
        error: "Le service ne répond pas. Vérifiez votre connexion puis réessayez.",
      };
    }
  },

  remove(id: string) {
    return mapped(
      request("DELETE", `${BASE_PATH}/${encodeURIComponent(id)}`),
      shape({ success: f.bool(), deleted: f.bool() }),
    );
  },
};
