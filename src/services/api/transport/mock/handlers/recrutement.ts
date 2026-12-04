/**
 * Faux serveur — Recrutement (contexte contenu) : offres publiées par l'équipe et candidatures reçues.
 * Point d'entrée ; une route par sujet dans ./recrutement/. Mêmes règles que la future API Rust
 * (api/contracts/v1/contenu.yaml) ; collections ajoutées à la volée par `recruitment()`.
 */
import type { MockRoute } from "../router";
import { offerRoutes } from "./recrutement/offers";
import { submissionRoutes } from "./recrutement/submissions";

export const recrutementRoutes: MockRoute[] = [...offerRoutes, ...submissionRoutes];
