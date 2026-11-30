import { useEffect, useState } from "react";
import { store } from "@/shared/state/store";
import type { CourseDTO } from "@/services/api/contract/types";
import { catalogApi } from "@/services/api/endpoints/catalog";

/**
 * Catalogue Academy (GET /api/courses : formations publiées).
 * Chargement direct au montage : une formation publiée par un formateur apparaît dès l'ouverture de la page.
 */
export const useAcademyCourses = () => {
  const [courses, setCourses] = useState<CourseDTO[]>(() => store.courses || []);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    let active = true;
    catalogApi.listCourses().then((r) => {
      if (!active) return;
      if (r.ok && Array.isArray(r.data?.courses)) setCourses(r.data!.courses);
      else if (store.courses?.length) setCourses(store.courses); // repli sur le catalogue déjà chargé
      setSettled(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return {
    courses,
    isLoading: !settled && courses.length === 0,
  };
};
