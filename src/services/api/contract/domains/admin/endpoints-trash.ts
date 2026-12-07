/** Contrat des opérations de corbeille administrateur. */
import type { EndpointSpec } from "../../endpoints";
import { F } from "./schemas";
import { ADMIN, E400V, E401, E403, E404 } from "./endpoint-errors";

export const ADMIN_TRASH_ENDPOINTS: EndpointSpec[] = [
  {
    id: "admin.confirmationPin.update",
    method: "POST",
    path: "/api/admin/confirmation-pin",
    auth: ADMIN,
    request: "{ currentPin: 4 chiffres, newPin: 4 chiffres distinct du PIN de connexion }",
    response: "{ message }",
    errors: [E400V, E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.trash.ambassadors",
    method: "GET",
    path: "/api/admin/trash/ambassadors",
    auth: ADMIN,
    response: "{ items: { id, entityType: AMBASSADOR, entityId, label, deletedBy, deletedAt }[] }",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.trash.ambassadors.restore",
    method: "POST",
    path: "/api/admin/trash/ambassadors/:id/restore",
    auth: ADMIN,
    response: "{ message } — candidature restaurée",
    errors: [E401, E403, E404],
    status: "done",
    owner: F,
  },
  {
    id: "admin.trash.list",
    method: "GET",
    path: "/api/admin/trash",
    auth: ADMIN,
    response: "{ items: { id, entityType, entityId, label, deletedBy, deletedAt }[] }",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.trash.restore",
    method: "POST",
    path: "/api/admin/trash/:id/restore",
    auth: ADMIN,
    response: "{ message } — compte restauré",
    errors: [E401, E403, E404, { status: 409, when: "Conflit d'identifiant ou élément déjà restauré" }],
    status: "done",
    owner: F,
  },
  {
    id: "admin.trash.purge",
    method: "DELETE",
    path: "/api/admin/trash/:id",
    auth: ADMIN,
    request: "{ confirmationPin: 4 chiffres }",
    response: "{ message } — compte anonymisé définitivement, historiques conservés",
    errors: [E400V, E401, E403, E404],
    status: "done",
    owner: F,
  },
];
