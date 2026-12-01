/**
 * Cycle de vie (machine à états) : la liste des passages de statut autorisés, écrite une seule fois par domaine.
 * L'écran s'en sert pour n'afficher que les actions possibles ; le faux serveur (puis le service Rust) pour refuser les autres.
 *
 *   const ORDER = defineLifecycle({ EN_ATTENTE: ["EN_PREPARATION", "ANNULEE"], EN_PREPARATION: ["EXPEDIEE", "ANNULEE"], … });
 *   ORDER.can("EXPEDIEE", "ANNULEE")   // false
 *   ORDER.next("EN_ATTENTE")           // ["EN_PREPARATION", "ANNULEE"]
 */
export interface Lifecycle<S extends string> {
  /** Tous les statuts connus. */
  readonly states: readonly S[];
  /** Statuts atteignables depuis `from`. */
  next(from: S): readonly S[];
  /** Le passage `from → to` est-il permis ? */
  can(from: S, to: S): boolean;
  /** Statut final (plus aucun passage possible). */
  isFinal(state: S): boolean;
  /** Vérifie un passage : `null` si permis, sinon un message en français. */
  check(from: S, to: S, labels?: Partial<Record<S, string>>): string | null;
}

export function defineLifecycle<S extends string>(transitions: Record<S, readonly S[]>): Lifecycle<S> {
  const states = Object.keys(transitions) as S[];
  return {
    states,
    next: (from) => transitions[from] ?? [],
    can: (from, to) => (transitions[from] ?? []).includes(to),
    isFinal: (state) => (transitions[state] ?? []).length === 0,
    check(from, to, labels) {
      if (from === to) return null;
      if ((transitions[from] ?? []).includes(to)) return null;
      const name = (s: S) => labels?.[s] ?? s;
      return (transitions[from] ?? []).length === 0
        ? `Statut « ${name(from)} » définitif : plus aucune modification possible.`
        : `Passage impossible de « ${name(from)} » à « ${name(to)} ».`;
    },
  };
}
