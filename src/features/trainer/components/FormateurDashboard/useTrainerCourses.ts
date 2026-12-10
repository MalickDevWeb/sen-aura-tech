/**
 * Données de l'espace formateur : SES formations et SES inscrits (GET /api/trainer/courses, GET /api/trainer/students),
 * écritures via `trainerApi` (suppression, publication). Les listes sont aussi remontées au parent.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { trainerApi, type TrainerCourseDTO, type TrainerEnrollmentDTO } from "@/services/api/endpoints/trainer";
import { runBatchAction } from "@/shared/ui";
import { normalizeCourse } from "../../utils/courseHelpers";

export function useTrainerCourses(
  setFormateurCourses: (courses: any[]) => void,
  setFormateurStudents: (students: any[]) => void,
) {
  const [rawCourses, setRawCourses] = useState<TrainerCourseDTO[]>([]);
  const [enrollments, setEnrollments] = useState<TrainerEnrollmentDTO[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const courses = useMemo(() => rawCourses.map(normalizeCourse), [rawCourses]);
  const [toDelete, setToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Remonte les listes au parent sans dépendre de l'identité de ses setters
  const pushCourses = useStableRef(setFormateurCourses);
  const pushStudents = useStableRef(setFormateurStudents);

  const loadCourses = useCallback(async () => {
    const r = await trainerApi.listCourses();
    setLoadingCourses(false);
    if (r.ok && r.data) {
      setRawCourses(r.data.courses);
      pushCourses.current(r.data.courses);
    } else setError(`Formations indisponibles : ${r.error}`);
  }, [pushCourses]);

  const loadStudents = useCallback(async () => {
    const r = await trainerApi.listStudents();
    setLoadingStudents(false);
    if (r.ok && r.data) {
      setEnrollments(r.data.enrollments);
      pushStudents.current(r.data.enrollments);
    } else setError(`Inscrits indisponibles : ${r.error}`);
  }, [pushStudents]);

  useEffect(() => {
    void loadCourses();
    void loadStudents();
  }, [loadCourses, loadStudents]);

  const commitCourses = (next: TrainerCourseDTO[]) => {
    setRawCourses(next);
    pushCourses.current(next);
  };
  const upsertCourse = (c: TrainerCourseDTO) => commitCourses([c, ...rawCourses.filter((x) => x.id !== c.id)]);
  const upsertEnrollment = (e: TrainerEnrollmentDTO) => {
    const next = enrollments.map((x) => (x.id === e.id ? e : x));
    setEnrollments(next);
    pushStudents.current(next);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    const r = await trainerApi.deleteCourse(toDelete.id);
    setDeleting(false);
    if (r.ok) {
      commitCourses(rawCourses.filter((x) => x.id !== toDelete.id));
      // Avec des inscrits, la formation est archivée (ses apprenants gardent leur salle de classe).
      setInfo(
        r.data?.archived
          ? `« ${toDelete.title} » : formation archivée (elle a des inscrits).`
          : `« ${toDelete.title} » a été supprimée.`,
      );
    } else setError(`Suppression impossible : ${r.error}`);
    setToDelete(null);
  };

  const togglePublish = async (c: TrainerCourseDTO) => {
    const status = c.status === "PUBLIE" ? "BROUILLON" : "PUBLIE";
    const r = await trainerApi.updateCourse(c.id, { status });
    if (r.ok && r.data?.course) {
      upsertCourse(r.data.course);
      setInfo(
        status === "PUBLIE"
          ? `« ${c.title} » est publiée sur l'Academy.`
          : `« ${c.title} » est repassée en brouillon (masquée du catalogue).`,
      );
    } else {
      setError(r.status === 403 && status === "PUBLIE" ? r.error : `Statut non modifié : ${r.error}`);
      // 409 : formation archivée entre-temps (lecture seule, hors liste) → la liste est relue.
      if (r.status === 409) void loadCourses();
    }
  };

  const bulkSetStatus = async (rows: TrainerCourseDTO[], status: "PUBLIE" | "BROUILLON") => {
    setError(null);
    const res = await runBatchAction(rows, async (c) => {
      const r = await trainerApi.updateCourse(c.id, { status });
      if (r.ok && r.data?.course) upsertCourse(r.data.course);
      return r;
    });
    if (res.failed > 0) setError(`${res.succeeded} modifiée(s), ${res.failed} échec(s) : ${res.firstError}`);
    else setInfo(`${res.succeeded} formation(s) ${status === "PUBLIE" ? "publiée(s)" : "masquée(s)"}.`);
  };

  const bulkDelete = async (rows: TrainerCourseDTO[]) => {
    setError(null);
    const res = await runBatchAction(rows, (c) => trainerApi.deleteCourse(c.id));
    if (res.failed > 0) setError(`${res.succeeded} supprimée(s), ${res.failed} échec(s) : ${res.firstError}`);
    else setInfo(`${res.succeeded} formation(s) supprimée(s) ou archivée(s).`);
    void loadCourses();
  };

  const learners = useMemo(() => new Set(enrollments.map((e) => e.userId || e.studentName)).size, [enrollments]);

  return {
    courses,
    enrollments,
    learners,
    loadingCourses,
    loadingStudents,
    upsertCourse,
    upsertEnrollment,
    toDelete,
    setToDelete,
    deleting,
    confirmDelete,
    togglePublish,
    bulkSetStatus,
    bulkDelete,
    error,
    setError,
    info,
    setInfo,
  };
}

/** Référence stable vers la dernière version d'une fonction (setters du parent). */
function useStableRef<T>(value: T): React.MutableRefObject<T> {
  const ref = React.useRef(value);
  ref.current = value;
  return ref;
}
