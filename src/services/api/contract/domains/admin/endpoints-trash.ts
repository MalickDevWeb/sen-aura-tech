/** Contrat des opérations de corbeille administrateur. */
import type { EndpointSpec } from "../../endpoints";
import { F } from "./schemas";
import { ADMIN, E400V, E401, E403, E404 } from "./endpoint-errors";

export const ADMIN_TRASH_ENDPOINTS: EndpointSpec[] = [
  {
    id: "admin.trash.list",
    method: "GET",
    path: "/api/admin/trash",
    auth: ADMIN,
    response: "{ items: { id, entityType, entityId, label, deletedBy, deletedAt }[] } — aucune donnée privée du compte",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.trash.move",
    method: "POST",
    path: "/api/admin/trash",
    auth: ADMIN,
    request: "{ entityType: USER|PROFILE|RECORD|PARTNER|PRODUCT|COURSE|PORTFOLIO, entityId, confirmationPin }",
    response: "{ message } — élément déplacé, restaurable",
    errors: [E400V, E401, E403, E404],
    status: "done",
    owner: F,
  },
  {
    id: "admin.trash.restore",
    method: "POST",
    path: "/api/admin/trash/:id/restore",
    auth: ADMIN,
    response: "{ message } — élément restauré dans son espace d'origine",
    errors: [E401, E403, E404, { status: 409, when: "Conflit d'identifiant ou élément déjà restauré" }],
    status: "done",
    owner: F,
  },
  {
    id: "admin.trash.purge",
    method: "DELETE",
    path: "/api/admin/trash/:id",
    auth: ADMIN,
    request: "{ confirmationPin: 4–6 chiffres }",
    response: "{ message } — suppression définitive irréversible",
    errors: [E400V, E401, E403, E404],
    status: "done",
    owner: F,
  },
];
