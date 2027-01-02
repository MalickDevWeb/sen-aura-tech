import type { BootcampItem } from "@/config/system-config";
import type { RegistrationAction } from "../CourseDialog/CourseRegistrationActions";
import { categoryKeyOf, type AcademyCourse } from "../courseUtils";

export const bootcampToCourse = (bootcamp: BootcampItem): AcademyCourse => ({
  id: bootcamp.id,
  title: bootcamp.title,
  category: bootcamp.tag,
  categoryKey: categoryKeyOf(bootcamp.tag),
  instructor: "SEN AURA TECH",
  duration: bootcamp.duration,
  level: bootcamp.level,
  priceFCFA: 0,
  rating: 0,
  reviewsCount: 0,
  studentsCount: 0,
  thumbnail: bootcamp.imageUrl,
  attachmentImages: [],
  description: bootcamp.desc,
  curriculum: bootcamp.modules ?? [],
  certificate: false,
  reviews: [],
});

export const bootcampRegistrationActions = (
  bootcamp: BootcampItem,
  onDirect: () => void,
  openLink: (url: string) => void,
): RegistrationAction[] => {
  const externalUrl = bootcamp.externalUrl?.trim();
  const whatsappUrl = bootcamp.whatsappUrl?.trim();
  const whatsappGroupUrl = bootcamp.whatsappGroupUrl?.trim();

  return [
    ...(bootcamp.directRegistration === true ? [{ label: "Postuler sur SEN AURA TECH", onClick: onDirect }] : []),
    ...(externalUrl
      ? [{ label: "Lien d'inscription", onClick: () => openLink(externalUrl), variant: "outline" as const }]
      : []),
    ...(whatsappUrl
      ? [{ label: "WhatsApp individuel", onClick: () => openLink(whatsappUrl), variant: "outline" as const }]
      : []),
    ...(whatsappGroupUrl
      ? [{ label: "Groupe WhatsApp", onClick: () => openLink(whatsappGroupUrl), variant: "outline" as const }]
      : []),
  ];
};
