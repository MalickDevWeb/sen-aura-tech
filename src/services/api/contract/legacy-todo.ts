/** Routes historiques appelées par le frontend avant leur spécification (status « todo »).
 * Chacune est remplacée automatiquement par la route spécifiée dans contract/domains/* (même méthode + chemin). */
import type { EndpointSpec } from "./endpoints";
import { TODO_A_B_C } from "./legacy-todo/todo-a-b-c";
import { TODO_D_E_F } from "./legacy-todo/todo-d-e-f";

/* ================================================================== */
/* À FAIRE par les agents de domaine (appelés aujourd'hui par le front) */
/* ================================================================== */

export const TODO: EndpointSpec[] = [...TODO_A_B_C, ...TODO_D_E_F];
