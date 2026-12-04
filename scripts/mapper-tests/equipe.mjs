/** Équipe (mappers/equipe.ts) : réponse type Rust (snake_case, valeurs inconnues) et réponses du faux serveur. */
import { call, check, jiti, keeps, login, logout } from "./_harness.mjs";

const m = await jiti.import("@/services/api/mappers/equipe.ts");

const rights = m.toMyTeamRights({
  super_admin: "true",
  permissions: [
    { resource: "support.tickets", actions: ["LIRE", "modifier", "tout", "modifier"], scopes: [{ type: "all" }] },
  ],
  delegations: [
    {
      id: "d1",
      user_id: "u1",
      role_id: "r1",
      role_name: "Support client",
      scope: { type: "zone", value: "Thiès" },
      starts_at: "2026-11-01T00:00:00Z",
      ends_at: null,
      status: "en_pause",
      granted_by: "Admin",
      created_at: 1793750400,
    },
  ],
});
check(rights.superAdmin === false, "superAdmin seulement si le serveur envoie true (pas « true » en texte)");
check(
  rights.permissions[0].actions.join() === "lire,modifier",
  "actions : casse corrigée, inconnue écartée, doublon fusionné",
);
const d = rights.delegations[0];
check(
  d.status === "SUSPENDUE" && d.scope.type === "ITEM" && d.endsAt === null,
  "statut et périmètre illisibles → les plus prudents",
);
check(d.createdAt.startsWith("2026-11-04") && d.roleName === "Support client", "date epoch → ISO, snake_case lu");

const role = m.toTeamRole({
  id: "r2",
  name: "Finance",
  permissions: [
    { resource: "paiements.paiements", action: "valider" },
    { resource: "paiements.paiements", action: "approuver" },
  ],
  template: 1,
  status: "inconnu",
  members_count: "3",
});
check(
  role.permissions.length === 1 && role.template && role.status === "ARCHIVE" && role.membersCount === 3,
  "rôle : permission inconnue écartée, statut illisible = ARCHIVE",
);
check(
  m.toTeamResource({ id: "x.y", actions: ["lire"] }).reserved === true,
  "ressource : réservée si le serveur ne dit rien",
);

await login("771000009", "9999");
const P = "/api/v1/identite/admin/equipe";
const cat = (await call("GET", `${P}/permissions`)).data;
keeps(cat, m.toTeamCatalog(cat), "catalogue (faux serveur)");
const roles = (await call("GET", `${P}/roles`)).data;
keeps(roles.roles, roles.roles.map(m.toTeamRole), "rôles (faux serveur)");
const members = (await call("GET", `${P}/membres`)).data;
keeps(members.members, members.members.map(m.toTeamMember), "membres (faux serveur)");
logout();
await login("771000012", "1111");
const mine = (await call("GET", "/api/v1/identite/moi/droits")).data;
keeps(mine, m.toMyTeamRights(mine), "mes droits (faux serveur)");
logout();
