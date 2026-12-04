/**
 * Noyau partagé du domaine (« shared kernel », DDD) : notions communes à tous les domaines métier.
 * Fonctions PURES uniquement : pas de React, pas de réseau, pas de stockage — testables et traduisibles en Rust.
 * Les règles propres à un domaine vivent dans `features/<domaine>/domain/`, jamais ici.
 */
export * from "./money";
export * from "./lifecycle";
export * from "./deleted-account";
