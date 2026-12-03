/** Colonnes et actions du tableau « Mes formations ». */
import React from "react";
import { Eye, EyeOff, GraduationCap, LayoutList, Pencil, Trash2 } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Badge, Button, type DataTableColumn } from "@/shared/ui";
import { MediaThumb } from "@/shared/components/workspace/SpaceKit";
import { coursePrice } from "../../utils/courseHelpers";

export function buildCourseColumns(currency: "FCFA" | "EUR", onPreview: (course: any) => void): DataTableColumn<any>[] {
  return [
    {
      key: "course",
      header: "Formation",
      primary: true,
      render: (c) => (
        <div className="flex min-w-0 items-center gap-3">
          <MediaThumb
            url={c.thumbnail || c.videoUrl}
            type={c.thumbnail ? "image" : c.videoUrl ? "video" : undefined}
            alt={c.title}
            onClick={() => onPreview(c)}
          />
          <div className="min-w-0">
            <p className="truncate font-semibold text-navy-900">{c.title}</p>
            <p className="truncate text-[12.5px] text-ink-500">{[c.category, c.level].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Statut",
      aside: true,
      render: (c) => (c.status === "PUBLIE" ? <Badge tone="success">Publiée</Badge> : <Badge>Brouillon</Badge>),
    },
    { key: "duration", header: "Durée", render: (c) => <span className="text-ink-700">{c.duration || "—"}</span> },
    {
      key: "price",
      header: "Tarif",
      align: "right",
      render: (c) => (
        <span className="font-semibold">
          {coursePrice(c) > 0 ? formatCurrency(coursePrice(c), currency) : "Gratuit"}
        </span>
      ),
    },
    {
      key: "students",
      header: "Inscrits",
      align: "center",
      render: (c) => <Badge tone={(c.enrollmentsCount ?? 0) > 0 ? "gold" : "neutral"}>{c.enrollmentsCount ?? 0}</Badge>,
    },
  ];
}

interface CourseActionHandlers {
  onStudio: (course: any) => void;
  onPreview: (course: any) => void;
  onTogglePublish: (course: any) => void;
  onEdit: (course: any) => void;
  onDelete: (course: any) => void;
}

export const renderCourseActions = (h: CourseActionHandlers) => (c: any) => (
  <>
    <Button
      size="sm"
      variant="secondary"
      icon={<LayoutList className="h-4 w-4" />}
      title="Programme, séances en direct, devoirs et corrections"
      onClick={() => h.onStudio(c)}
    >
      Gérer
    </Button>
    <Button
      size="icon"
      variant="ghost"
      aria-label={`Aperçu de ${c.title}`}
      title="Aperçu"
      onClick={() => h.onPreview(c)}
    >
      <Eye className="h-4 w-4" />
    </Button>
    <Button
      size="icon"
      variant="ghost"
      aria-label={c.status === "PUBLIE" ? `Dépublier ${c.title}` : `Publier ${c.title}`}
      title={c.status === "PUBLIE" ? "Repasser en brouillon" : "Publier"}
      onClick={() => h.onTogglePublish(c)}
    >
      {c.status === "PUBLIE" ? <EyeOff className="h-4 w-4" /> : <GraduationCap className="h-4 w-4" />}
    </Button>
    <Button size="icon" variant="ghost" aria-label={`Modifier ${c.title}`} title="Modifier" onClick={() => h.onEdit(c)}>
      <Pencil className="h-4 w-4" />
    </Button>
    <Button
      size="icon"
      variant="ghost"
      aria-label={`Supprimer ${c.title}`}
      title="Supprimer"
      className="text-danger-500"
      onClick={() => h.onDelete(c)}
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  </>
);
