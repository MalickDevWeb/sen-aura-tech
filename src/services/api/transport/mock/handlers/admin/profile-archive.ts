/**
 * Profils métier archivés (machine à états du profil, api/specs/identite.yaml) :
 *  - supprimer un profil (admin) ou anonymiser son compte = l'archiver : la ligne reste (lisible par ce qui la
 *    référence) mais sort des listes et de la bascule ; ses abonnements en cours sont clos ;
 *  - un profil ARCHIVE ne se réactive plus par l'admin (409 ProfilArchive) ;
 *  - seul le titulaire (compte non anonymisé) le redemande : ARCHIVE → PENDING, même identifiant, historique gardé.
 * Les profils archivés vivent dans une collection à part, ajoutée à la base simulée de façon paresseuse : les
 * lectures existantes de `db.profiles` ne voient donc jamais un profil archivé.
 */
import type { MockDbData, MockProfileRow } from "../../db";

export type ArchivedProfile = MockProfileRow & { archivedAt: string };

function archive(db: MockDbData): ArchivedProfile[] {
  const x = db as MockDbData & { archivedProfiles?: ArchivedProfile[] };
  if (!x.archivedProfiles) x.archivedProfiles = [];
  return x.archivedProfiles;
}

/** Profil archivé par identifiant (pour répondre 409 au lieu de 404). */
export const findArchivedProfile = (db: MockDbData, id: string) => archive(db).find((p) => p.id === id);

/** Archive un profil : retiré des profils vivants, abonnements en cours clos (EXPIRED), date d'archivage posée. */
export function archiveProfile(db: MockDbData, row: MockProfileRow): void {
  const now = new Date().toISOString();
  for (const s of row.subscriptions) if (s.status !== "EXPIRED") s.status = "EXPIRED";
  db.profiles = db.profiles.filter((p) => p.id !== row.id);
  archive(db).push({ ...row, archivedAt: now });
}

/** Le titulaire redemande un profil du même type : ARCHIVE → PENDING (même ligne, historique conservé). */
export function restoreArchivedProfile(
  db: MockDbData,
  userId: string,
  type: MockProfileRow["profile_type"],
): MockProfileRow | undefined {
  const list = archive(db);
  const i = list.findIndex((p) => p.user_id === userId && p.profile_type === type);
  if (i < 0) return undefined;
  const { archivedAt: _archivedAt, ...row } = list[i];
  list.splice(i, 1);
  const restored: MockProfileRow = { ...row, status: "PENDING" };
  db.profiles.push(restored);
  return restored;
}
