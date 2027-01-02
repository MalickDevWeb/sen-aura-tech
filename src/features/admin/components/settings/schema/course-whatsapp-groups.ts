import type { AcademyCourseWhatsAppGroup } from "@/config/system-config";
import type { CollectionDef } from "../types";

export const courseWhatsAppGroupsCollection: CollectionDef = {
  path: "academy.courseWhatsAppGroups",
  itemName: "lien de groupe",
  addLabel: "Ajouter un groupe WhatsApp",
  empty: {
    title: "Aucun groupe WhatsApp de formation",
    text: "Associez un lien WhatsApp dédié à chaque formation.",
  },
  newItem: (): AcademyCourseWhatsAppGroup => ({
    id: `course-group-${Date.now()}`,
    courseId: "",
    courseTitle: "",
    whatsappGroupUrl: "",
  }),
  summary: (item: AcademyCourseWhatsAppGroup) => ({
    title: item.courseTitle || "Formation sans titre",
    subtitle: `ID : ${item.courseId || "à renseigner"}`,
    meta: "Groupe WhatsApp",
  }),
  fields: [
    {
      kind: "academy-course",
      path: "courseId",
      titlePath: "courseTitle",
      label: "Formation à associer",
      hint: "Recherchez par nom, catégorie ou formateur, puis sélectionnez la formation.",
      required: true,
      wide: true,
    },
    {
      kind: "text",
      path: "whatsappGroupUrl",
      label: "Lien du groupe WhatsApp",
      type: "url",
      httpsOnly: true,
      required: true,
      placeholder: "https://chat.whatsapp.com/...",
    },
  ],
};
