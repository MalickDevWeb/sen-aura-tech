import { useCallback, useEffect, useState } from "react";
import { getSession, on, sessionActions, sessionData } from "@/shared/shell";
import { getAuthToken } from "@/services/api/transport/token";
import { academyApi, type MyEnrollmentDTO } from "@/services/api/endpoints/academy";

const isLoggedIn = () => getSession().isLoggedIn || !!getAuthToken();

/**
 * Inscriptions de l'utilisateur connecté (GET /api/courses/my-enrollments), source de « Mes formations ».
 * Recopie aussi les identifiants dans `sessionData.enrolledCourseIds` pour les écrans qui lisent encore le store.
 */
export function useMyEnrollments() {
  const [enrollments, setEnrollments] = useState<MyEnrollmentDTO[]>([]);
  const [loading, setLoading] = useState(isLoggedIn);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!isLoggedIn()) {
      setEnrollments([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const r = await academyApi.myEnrollments();
    setLoading(false);
    if (!r.ok) {
      // 401 = session absente : rien à afficher, sans message d'erreur
      setError(r.status === 401 ? null : r.error);
      return;
    }
    const list = r.data?.enrollments || [];
    setError(null);
    setEnrollments(list);
    list.forEach((e) => sessionActions.markEnrolled(e.courseId));
  }, []);

  useEffect(() => {
    void reload();
    // Connexion, restauration de session ou déconnexion après le montage
    const offOut = on("USER_LOGGED_OUT", () => void reload());
    const offIn = on("USER_LOGGED_IN", () => void reload());
    return () => {
      offIn();
      offOut();
    };
  }, [reload]);

  return { enrollments, loading, error, reload };
}
