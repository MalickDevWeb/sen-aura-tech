import type { AdminTrashItemDTO } from "../contract/domains/admin";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toAdminTrashItem } from "../mappers/admin";

const id = (value: string) => encodeURIComponent(value);

const RESTORE_PATHS: Record<AdminTrashItemDTO["entityType"], (itemId: string) => string> = {
  USER: (itemId) => `/api/admin/trash/${id(itemId)}/restore`,
  PARTNER: (itemId) => `/api/admin/trash/partners/${id(itemId)}/restore`,
  PROSPECT: (itemId) => `/api/admin/trash/ambassador-prospects/${id(itemId)}/restore`,
  AMBASSADOR: (itemId) => `/api/admin/trash/ambassadors/${id(itemId)}/restore`,
  PRODUCT: (itemId) => `/api/admin/products/${id(itemId)}/restore`,
  COURSE: (itemId) => `/api/admin/courses/${id(itemId)}/restore`,
  QUOTE: (itemId) => `/api/admin/quotes/${id(itemId)}/restore`,
};

const PURGE_PATHS: Partial<Record<AdminTrashItemDTO["entityType"], (itemId: string) => string>> = {
  USER: (itemId) => `/api/admin/trash/${id(itemId)}`,
  AMBASSADOR: (itemId) => `/api/admin/trash/ambassadors/${id(itemId)}`,
};

const PURGEABLE_ENTITY_TYPES = new Set<AdminTrashItemDTO["entityType"]>(["USER", "COURSE", "AMBASSADOR"]);

const purgeIndisponible = () => ({
  ok: false,
  status: 400,
  data: null,
  error: "La purge définitive n'est pas prise en charge pour ce type d'élément.",
});

/** Endpoints de corbeille administration (lister, restaurer, purger définitivement). */
export const adminTrashApi = {
  async listTrash() {
    const [users, partners, prospects, ambassadors, products, courses, quotes] = await Promise.all([
      mapped(request("GET", "/api/admin/trash"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/partners"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/ambassador-prospects"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/ambassadors"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/products"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/courses"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/quotes"), shape({ items: f.list(toAdminTrashItem) })),
    ]);
    const failed = [users, partners, prospects, ambassadors, products, courses, quotes].find((result) => !result.ok);
    if (failed) return { ...failed, data: null };
    return {
      ok: true,
      status: 200,
      error: null,
      data: {
        items: [
          ...(users.data?.items ?? []),
          ...(partners.data?.items ?? []),
          ...(prospects.data?.items ?? []),
          ...(ambassadors.data?.items ?? []),
          ...(products.data?.items ?? []),
          ...(courses.data?.items ?? []),
          ...(quotes.data?.items ?? []),
        ],
      },
    };
  },
  restoreTrash(item: AdminTrashItemDTO) {
    return mapped(
      request("POST", RESTORE_PATHS[item.entityType](item.id)),
      shape({ restored: f.optBool(), message: f.optStr() }),
    );
  },
  purgeTrash(item: AdminTrashItemDTO, confirmationPin: string) {
    const path = PURGE_PATHS[item.entityType];
    if (!path) return Promise.resolve(purgeIndisponible());
    return mapped(
      request("DELETE", path(item.id), { body: { confirmationPin } }),
      shape({ purged: f.optBool(), message: f.optStr() }),
    );
  },
  bulkRestoreTrash(items: Pick<AdminTrashItemDTO, "entityType" | "id">[]) {
    return request<{
      succeeded: Array<{ entityType: string; id: string }>;
      failed: Array<{ entityType: string; id: string; error: string }>;
    }>("POST", "/api/admin/trash/bulk-restore", {
      body: { items: items.map((i) => ({ entityType: i.entityType, id: i.id })) },
    });
  },
  bulkPurgeTrash(items: Pick<AdminTrashItemDTO, "entityType" | "id">[], confirmationPin: string) {
    if (items.some((item) => !PURGEABLE_ENTITY_TYPES.has(item.entityType))) {
      return Promise.resolve(purgeIndisponible());
    }
    return request<{
      succeeded: Array<{ entityType: string; id: string }>;
      failed: Array<{ entityType: string; id: string; error: string }>;
    }>("POST", "/api/admin/trash/bulk-purge", {
      body: { items: items.map((i) => ({ entityType: i.entityType, id: i.id })), confirmationPin },
    });
  },
  testCleanup(items: Pick<AdminTrashItemDTO, "entityType" | "id">[]) {
    return request<{
      succeeded: Array<{ entityType: string; id: string }>;
      failed: Array<{ entityType: string; id: string; error: string }>;
    }>("POST", "/api/admin/trash/test-cleanup", {
      body: { items: items.map((i) => ({ entityType: i.entityType, id: i.id })), confirmation: "DELETE_TEST_DATA" },
    });
  },
};
