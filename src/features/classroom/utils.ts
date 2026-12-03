/** Outils d'affichage de la salle de classe. */
import type { FieldErrors } from "@/shared/validation";

export const fmtDateTime = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString("fr-FR", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
export const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "";

/** Valeur pour <input type="datetime-local"> (heure locale). */
export function toLocalInput(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
/** Heure locale saisie → ISO (vide = undefined). */
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : undefined);

/** Lien YouTube → adresse d'intégration (sans cookies), sinon null. */
export function youtubeEmbed(url?: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

export const isVideoFile = (url?: string) =>
  !!url && (/\.(mp4|webm|mov)(\?|$)/i.test(url) || url.startsWith("data:video/") || url.includes("/video/upload/"));
export const isPdf = (url?: string) => !!url && (/\.pdf(\?|$)/i.test(url) || url.startsWith("data:application/pdf"));

/** Erreurs « modules.0.lessons.1.url » → « Module 1 › Leçon 2 : message ». */
export function describeErrors(errors: FieldErrors, max = 4): string[] {
  return Object.entries(errors)
    .slice(0, max)
    .map(([key, msg]) => {
      const parts: string[] = [];
      const m = key.match(/modules\.(\d+)/);
      const l = key.match(/lessons\.(\d+)/);
      const r = key.match(/resources\.(\d+)/);
      const q = key.match(/questions\.(\d+)/);
      if (m) parts.push(`Module ${Number(m[1]) + 1}`);
      if (l) parts.push(`Leçon ${Number(l[1]) + 1}`);
      if (r) parts.push(`Ressource ${Number(r[1]) + 1}`);
      if (q) parts.push(`Question ${Number(q[1]) + 1}`);
      return parts.length ? `${parts.join(" › ")} : ${msg}` : msg;
    });
}

let seq = 0;
/** Clé locale stable d'un élément en cours d'édition (non envoyée au serveur). */
export const localKey = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;
