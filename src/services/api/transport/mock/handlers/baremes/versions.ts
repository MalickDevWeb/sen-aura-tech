/**
 * Faux serveur — mécanique commune des barèmes datés : versions en ajout seul, sans chevauchement.
 * Publier ferme la version précédente de la même portée (origine, formule…) à la date de début de la nouvelle.
 */
import { isPastValidFrom, type ScaleVersionDTO } from "../../../../contract/domains/baremes.schemas";
import { newId } from "../../db";

/** Version valable à l'instant `at` (null si aucune). */
export function versionAt<V extends ScaleVersionDTO>(list: V[], at = Date.now()): V | null {
  return list.find((v) => Date.parse(v.validFrom) <= at && (!v.validTo || at < Date.parse(v.validTo))) ?? null;
}

/** Plus récentes d'abord (date de début décroissante). */
export const newestFirst = <V extends ScaleVersionDTO>(list: V[]): V[] =>
  list.slice().sort((a, b) => b.validFrom.localeCompare(a.validFrom));

export type PublishOutcome<V> = { version: V } | { refused: "past" | "conflict" };

/**
 * Ajoute une version à `list` (même portée) :
 *  - début dans le passé → refus « past » (422) ;
 *  - début avant ou égal à celui de la dernière version publiée → refus « conflict » (409 : une version plus
 *    récente existe, l'écran doit recharger) ;
 *  - sinon la dernière version est fermée à cette date et la nouvelle est ajoutée.
 */
export function publishVersion<V extends ScaleVersionDTO>(
  list: V[],
  values: Omit<V, keyof ScaleVersionDTO>,
  meta: { validFrom?: string; publishedBy: string },
): PublishOutcome<V> {
  if (isPastValidFrom(meta.validFrom)) return { refused: "past" };
  const start = meta.validFrom ? new Date(meta.validFrom).toISOString() : new Date().toISOString();
  const latest = newestFirst(list)[0];
  if (latest && latest.validFrom >= start) return { refused: "conflict" };
  if (latest) latest.validTo = start;
  const version = { ...values, id: newId("BAR"), validFrom: start, publishedBy: meta.publishedBy } as V;
  list.push(version);
  return { version };
}
