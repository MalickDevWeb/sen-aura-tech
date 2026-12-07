import { createElement, useRef, type ChangeEvent } from "react";
import { adminCoursesApi } from "@/services/api/endpoints/academy";
import { useNotice } from "@/shared/ui";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";

export function useCourseTrash(
  courses: any[],
  commit: (next: any[]) => void,
  confirm: ReturnType<typeof useAdminConfirm>["confirm"],
  notify: ReturnType<typeof useNotice>["notify"],
) {
  const deletePinRef = useRef("");

  return (course: any) => {
    deletePinRef.current = "";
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
          defaultValue: "",
          onChange: (event: ChangeEvent<HTMLInputElement>) => {
            const nextPin = event.target.value.replace(/\D/g, "").slice(0, 4);
            event.target.value = nextPin;
            deletePinRef.current = nextPin;
          },
          className: "w-full rounded-xl border border-ink-200 px-3 py-2 font-mono text-lg tracking-[0.35em]",
        }),
      ),
      danger: true,
      onConfirm: async () => {
        const currentPin = deletePinRef.current;
        if (!/^\d{4}$/.test(currentPin)) return notify("error", "Saisissez le PIN de confirmation (4 chiffres).");
        const res = await adminCoursesApi.remove(String(course.id), currentPin);
        deletePinRef.current = "";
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
