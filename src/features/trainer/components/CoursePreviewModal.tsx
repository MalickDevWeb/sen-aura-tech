/**
 * Aperçu d'une formation du formateur (ressources réellement attachées) dans le Dialog partagé.
 */
import React from "react";
import { Clock, ExternalLink, FileText, Globe, Users, Video } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Badge, Dialog, buttonClass } from "@/shared/ui";
import { normalizeCourse } from "../utils/courseHelpers";
import { MediaThumb } from "@/shared/components/workspace/SpaceKit";

interface CoursePreviewModalProps {
  course: any;
  onClose: () => void;
  currency: "FCFA" | "EUR";
}

export const CoursePreviewModal: React.FC<CoursePreviewModalProps> = ({ course, onClose, currency }) => {
  if (!course) return null;
  const c = normalizeCourse(course);
  const pdfUrl: string | undefined = c.pdfDoc?.url || c.pdfUrl;
  const attachments: string[] = Array.isArray(c.attachmentImages) ? c.attachmentImages.filter(Boolean) : [];
  const resources = [
    c.youtubeUrl && { icon: <Video className="h-4 w-4" />, label: "Vidéo YouTube", href: c.youtubeUrl },
    c.appUrl && { icon: <Globe className="h-4 w-4" />, label: "Application / site de démonstration", href: c.appUrl },
    pdfUrl && { icon: <FileText className="h-4 w-4" />, label: c.pdfDoc?.name || "Support PDF", href: pdfUrl },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; href: string }[];

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={c.title}
      description={[c.category, c.level].filter(Boolean).join(" · ")}
    >
      <div className="space-y-5">
        <div className="overflow-hidden rounded-2xl bg-ink-50">
          {c.videoUrl ? (
            <video
              src={c.videoUrl}
              poster={c.thumbnail}
              controls
              playsInline
              className="aspect-video w-full bg-navy-950 object-contain"
            />
          ) : c.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={c.thumbnail}
              alt={c.title}
              className="aspect-video w-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="flex aspect-video items-center justify-center">
              <MediaThumb alt="Aucun média" size={64} />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="navy">{c.priceFCFA > 0 ? formatCurrency(c.priceFCFA, currency) : "Gratuit"}</Badge>
          {c.duration && (
            <Badge tone="neutral">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {c.duration}
            </Badge>
          )}
          <Badge tone="gold">
            <Users className="h-3.5 w-3.5" aria-hidden="true" /> {c.studentsCount} inscrit
            {c.studentsCount > 1 ? "s" : ""}
          </Badge>
        </div>

        {c.description && <p className="text-[14px] leading-relaxed text-ink-700">{c.description}</p>}

        {attachments.length > 0 && (
          <div>
            <h3 className="mb-2 text-[14px] font-bold text-navy-900">Supports</h3>
            <div className="flex flex-wrap gap-2">
              {attachments.map((a) => (
                <a key={a} href={a} target="_blank" rel="noopener noreferrer" className="rounded-xl hover:opacity-90">
                  <MediaThumb url={a} alt="Support de cours" size={72} />
                </a>
              ))}
            </div>
          </div>
        )}

        <div>
          <h3 className="mb-2 text-[14px] font-bold text-navy-900">Ressources liées</h3>
          {resources.length ? (
            <ul className="divide-y divide-ink-100 rounded-2xl border border-ink-100">
              {resources.map((r) => (
                <li key={r.href} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                    {r.icon}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-navy-900">{r.label}</span>
                  <a href={r.href} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "sm")}>
                    Ouvrir <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13.5px] text-ink-600">Aucune ressource externe n'est liée à ce module.</p>
          )}
        </div>
      </div>
    </Dialog>
  );
};
