import type { ParticipantAdminDto } from "@/services/api/endpoints/academyCohortes";

export function exportParticipantsCsv(participants: ParticipantAdminDto[], courseId: string) {
  const header = ["Nom", "Statut", "Source", "Test", "Groupe", "Telephone", "Email", "Date"];
  const rows = participants.map((participant) => [
    participant.nomApprenant,
    participant.statut,
    participant.source,
    participant.estTest ? "OUI" : "NON",
    participant.groupeNom || "Non affecté",
    participant.telephone || "",
    participant.email || "",
    participant.creeLe.slice(0, 10),
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(";"))
    .join("\n");
  const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" }));
  const anchor = Object.assign(document.createElement("a"), {
    href: url,
    download: `inscrits-${courseId.slice(0, 8)}.csv`,
  });
  anchor.click();
  URL.revokeObjectURL(url);
}
