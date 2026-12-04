/** Faux serveur — Équipe (identite) : rôles sur mesure, délégations, « mes droits ». Garde centrale : equipe/guard.ts. */
import type { MockRoute } from "../router";
import { teamDelegationRoutes } from "./equipe/delegations";
import { teamRoleRoutes } from "./equipe/roles";

export const equipeRoutes: MockRoute[] = [...teamRoleRoutes, ...teamDelegationRoutes];
