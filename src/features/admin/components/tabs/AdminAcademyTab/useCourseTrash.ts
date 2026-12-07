import { createElement, useState, type ChangeEvent } from "react";
import { adminCoursesApi } from "@/services/api/endpoints/academy";
import { useNotice } from "@/shared/ui";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";

export function useCourseTrash(
  courses: any[],
  commit: (next: any[]) => void,
  confirm: ReturnType<typeof useAdminConfirm>["confirm"],
  notify: ReturnType<typeof useNotice>["notify"],
) {
  const [deletePin, setDeletePin] = useState("");

  return (course: any) => {
    setDeletePin("");
    return confirm({
      title: "Supprimer cette formation ?",
      message: `« ${course.title} » sera déplacée dans la corbeille.`,
      content: createElement(
        "div",
        { className: "space-y-2" },
        createElement(
          "label",
          { htmlFor: "admin-course-trash-pin", className: "block text-sm font-semibold" },
          "PIN de confirmation (4 chiffres)",
        ),
        createElement("input", {
          id: "admin-course-trash-pin",
          type: "text",
          inputMode: "numeric",
          autoComplete: "off",
          autoCorrect: "off",
          autoCapitalize: "off",
          spellCheck: false,
          maxLength: 4,
          value: deletePin,
          onChange: (event: ChangeEvent<HTMLInputElement>) => setDeletePin(event.target.value.replace(/\D/g, "").slice(0, 4)),
          className: "w-full rounded-xl border border-ink-200 px-3 py-2 font-mono text-lg tracking-[0.35em]",
        }),
      ),
      danger: true,
      onConfirm: async () => {
        if (!/^\d{4}$/.test(deletePin)) return notify("error", "Saisissez le PIN de confirmation (4 chiffres).");
        const res = await adminCoursesApi.remove(String(course.id), deletePin);
        setDeletePin("");
        if (!res.ok) return notify("error", `Suppression impossible : ${res.error}`);
        commit(courses.filter((item) => item.id !== course.id));
        notify(
          "success",
          res.data?.archived
            ? `« ${course.title} » : formation archivée (elle a des inscrits).`
            : `« ${course.title} » déplacée dans la corbeille.`,
        );
      },
    });
  };
}
