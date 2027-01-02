import React from "react";
import { Award, BarChart3, Clock, Users } from "lucide-react";
import { Badge, Rating, UserAvatar } from "@/shared/ui";
import { ShareRow } from "@/shared/components/ShareButtons";
import { pathForTab, SITE_ORIGIN } from "@/shared/routes";
import type { AcademyCourse } from "../courseUtils";
import { CourseDetailTabs, type DetailTab } from "./CourseDetailTabs";
import { CoursePosterGallery } from "./CoursePosterGallery";
import type { DisponibiliteFormationDto } from "@/services/api/endpoints/academyCohortes";
import { Button } from "@/shared/ui";
import { openExternal } from "@/services/notifications";

const courseUrl = (id: string) => `${SITE_ORIGIN}${pathForTab("academy", { formation: id })}`;

export const CourseDialogOverview: React.FC<{
  course: AcademyCourse;
  availabilityEnabled: boolean;
  availability: DisponibiliteFormationDto | null;
  shareUrl?: string;
  shareSubject?: string;
  shareText?: string;
  whatsappGroupUrl?: string;
  tab: DetailTab;
  setTab: (tab: DetailTab) => void;
}> = ({
  course,
  availabilityEnabled,
  availability,
  shareUrl,
  shareSubject,
  shareText,
  whatsappGroupUrl,
  tab,
  setTab,
}) => {
  const countLabel =
    availability && availability.capaciteMax != null
      ? `${availability.placesOccupees}/${availability.capaciteMax} places occupées (${availability.placesRestantes ?? 0} restantes)`
      : `${availability?.confirmes ?? course.studentsCount} inscrit${(availability?.confirmes ?? course.studentsCount) > 1 ? "s" : ""}`;
  const meta = [
    course.duration && { icon: <Clock className="h-4 w-4" />, label: course.duration },
    course.level && { icon: <BarChart3 className="h-4 w-4" />, label: course.level },
    availabilityEnabled && { icon: <Users className="h-4 w-4" />, label: countLabel },
    course.certificate && { icon: <Award className="h-4 w-4" />, label: "Certificat inclus" },
  ].filter(Boolean) as { icon: React.ReactNode; label: string }[];

  return (
    <>
      <div className="grid gap-6 md:grid-cols-[260px_1fr] md:items-start">
        <CoursePosterGallery course={course} />
        <div className="min-w-0 pr-6">
          <Badge tone="info">{course.category}</Badge>
          <h2 className="mt-2 text-[20px] font-extrabold leading-tight text-navy-900 sm:text-[24px]">{course.title}</h2>
          <Rating value={course.rating} count={course.reviewsCount} className="mt-2" />
          <ul className="mt-4 flex flex-wrap gap-2 text-[12.5px] font-medium text-navy-900">
            {meta.map((item) => (
              <li
                key={item.label}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ink-100 bg-ink-50/80 px-2.5 py-1"
              >
                <span className="text-navy-700">{item.icon}</span>
                {item.label}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-ink-50 p-3">
            <UserAvatar name={course.instructor} src={course.instructorAvatar} size={40} />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-navy-900">{course.instructor}</p>
              {course.instructorRole && <p className="truncate text-[12.5px] text-ink-600">{course.instructorRole}</p>}
            </div>
          </div>
          <ShareRow
            className="mt-4 border-t border-ink-100 pt-3"
            url={shareUrl ?? courseUrl(course.id)}
            subject={shareSubject ?? `la formation « ${course.title} »`}
            text={
              shareText ??
              `Formation SEN AURA Academy : ${course.title}${course.duration ? ` (${course.duration})` : ""}. Découvrez et inscrivez-vous ici :`
            }
          />
        </div>
      </div>
      <CourseDetailTabs course={course} tab={tab} setTab={setTab} />
      {whatsappGroupUrl && (
        <div className="mt-4 flex justify-end">
          <Button variant="outline" onClick={() => openExternal(whatsappGroupUrl)}>
            Rejoindre le groupe WhatsApp
          </Button>
        </div>
      )}
    </>
  );
};
