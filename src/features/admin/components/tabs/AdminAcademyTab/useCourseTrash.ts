import { createElement, useRef, type ChangeEvent } from "react";
import { adminCoursesApi } from "@/services/api/endpoints/academy";
import { courseUpdateSchema } from "@/services/api/contract/domains/academy.schemas";
import { validate } from "@/shared/validation";
import { runBatchAction, useNotice } from "@/shared/ui";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { useBulkPinAction } from "../../../hooks/useBulkPinAction";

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

export function useBulkCourseActions(
  courses: any[],
  commit: (next: any[]) => void,
  confirm: ReturnType<typeof useAdminConfirm>["confirm"],
  notify: ReturnType<typeof useNotice>["notify"],
) {
  const confirmWithPin = useBulkPinAction(confirm, notify);
  const bulkSetStatus = async (rows: any[], status: "PUBLIE" | "BROUILLON", clear: () => void) => {
    const checked = validate(courseUpdateSchema, { status });
    if (!checked.ok) return notify("error", Object.values(checked.errors)[0] || "Statut invalide.");
    const updated = new Map<string, any>();
    const res = await runBatchAction(rows, async (c) => {
      const r = await adminCoursesApi.update(String(c.id), checked.data);
      if (r.ok) updated.set(String(c.id), { ...c, ...(r.data?.course ?? {}), status });
      return r;
    });
    if (updated.size > 0) commit(courses.map((item) => updated.get(String(item.id)) ?? item));
    if (res.failed > 0) notify("error", `${res.succeeded} modifié(s), ${res.failed} échec(s) : ${res.firstError}`);
    else notify("success", `${res.succeeded} formation(s) ${status === "PUBLIE" ? "publiée(s)" : "masquée(s)"}.`);
    clear();
  };
  const bulkDeleteCourses = (rows: any[], clear: () => void) =>
    confirmWithPin({
      title: `Supprimer ${rows.length} formation${rows.length > 1 ? "s" : ""} ?`,
      message:
        "Les formations sélectionnées seront déplacées dans la corbeille (ou archivées si elles ont des inscrits).",
      confirmLabel: "Supprimer",
      onConfirm: async (pin) => {
        const removed = new Set<string>();
        const res = await runBatchAction(rows, async (c) => {
          const r = await adminCoursesApi.remove(String(c.id), pin);
          if (r.ok) removed.add(String(c.id));
          return r;
        });
        if (removed.size > 0) commit(courses.filter((item) => !removed.has(String(item.id))));
        if (res.failed > 0)
          notify("error", `${res.succeeded} supprimée(s), ${res.failed} échec(s) : ${res.firstError}`);
        else notify("success", `${res.succeeded} formation(s) supprimée(s) ou archivée(s).`);
        clear();
      },
    });
  return { bulkSetStatus, bulkDeleteCourses };
}
