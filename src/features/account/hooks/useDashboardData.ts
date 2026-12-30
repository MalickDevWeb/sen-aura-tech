/**
 * Données partagées par les espaces du tableau de bord, chargées selon le rôle actif
 * via les fonctions typées de `@/services/api/endpoints/*` (jamais `fetch`) :
 *  - ADMIN     : comptes, prestataires, catalogue, commandes, formations (brouillons compris), apprenants ;
 *  - VENDEUR   : SES produits et les commandes contenant ses produits ;
 *  - FORMATEUR : SES formations et SES apprenants.
 * (L'espace Pro charge lui-même ses réservations et missions.)
 * Une liste que le serveur n'a pas pu rendre (réseau, 5xx) est signalée dans `loadFailures` (jamais une liste vide
 * silencieuse) ; `reload` relance le chargement. Un refus de droit (403, espace Équipe) n'est pas une panne.
 */
import { useState, useEffect } from "react";
import { sessionData } from "@/shared/shell";
import { adminApi } from "@/services/api/endpoints/admin";
import { adminCoursesApi } from "@/services/api/endpoints/academy";
import { catalogApi } from "@/services/api/endpoints/catalog";
import { shopApi } from "@/services/api/endpoints/shop";
import { trainerApi } from "@/services/api/endpoints/trainer";
import { vendorApi } from "@/services/api/endpoints/vendor";

/** Ligne « apprenant » attendue par les onglets Academy (admin et formateur). */
const studentRow = (e: {
  id: string;
  studentName: string;
  phone?: string | null;
  courseTitle: string;
  progressPercent: number;
  certificateId?: string;
  certificateRevoked?: boolean;
  createdAt: string;
}) => ({
  id: e.id,
  name: e.studentName,
  phone: e.phone || "",
  course: e.courseTitle,
  progress: e.progressPercent,
  certificateId: e.certificateId,
  certificateRevoked: e.certificateRevoked,
  date: new Date(e.createdAt).toLocaleDateString("fr-FR"),
});

/** Réponse d'un appel : panne seulement si le serveur n'a pas répondu ou a échoué (pas un refus de droit). */
const isOutage = (res: { ok: boolean; status: number }) => !res.ok && (res.status === 0 || res.status >= 500);

export function useDashboardData(role: string) {
  const [loadFailures, setLoadFailures] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [adminPros, setAdminPros] = useState<any[]>([]);
  const [adminProducts, setAdminProducts] = useState<any[]>([]);
  const [adminOrders, setAdminOrders] = useState<any[]>(sessionData.orders);

  const [vendeurProducts, setVendeurProducts] = useState<any[]>([]);
  const [vendeurOrders, setVendeurOrders] = useState<any[]>([]);

  const [formateurCourses, setFormateurCourses] = useState<any[]>([]);
  const [formateurStudents, setFormateurStudents] = useState<any[]>([]);

  useEffect(() => {
    let alive = true;
    setLoadFailures([]);
    /** Appel → `apply(données)` si la page est encore là ; panne (réseau, 5xx) notée sous `label`. */
    const load = <R extends { ok: boolean; status: number }>(label: string, call: Promise<R>, apply: (r: R) => void) =>
      void call.then((res) => {
        if (!alive) return;
        if (isOutage(res)) setLoadFailures((prev) => (prev.includes(label) ? prev : [...prev, label]));
        else if (res.ok) apply(res);
      });

    if (role === "ADMIN") {
      load("comptes", adminApi.listUsers(), (r) => {
        if (r.data?.users) setAdminUsers(r.data.users.map((u) => ({ ...u, name: u.fullName })));
      });
      // Catalogue déjà lu par le store au démarrage : on le reprend au lieu de le redemander au serveur.
      if (sessionData.providers.length) setAdminPros(sessionData.providers);
      else load("prestataires", catalogApi.listProviders(), (r) => r.data?.providers && setAdminPros(r.data.providers));
      if (sessionData.products.length) setAdminProducts(sessionData.products);
      else load("catalogue", catalogApi.listProducts(), (r) => r.data?.products && setAdminProducts(r.data.products));
      load("commandes", shopApi.adminListOrders(), (r) => r.data?.orders && setAdminOrders(r.data.orders));
      load("formations", adminCoursesApi.list(), (r) => r.data?.courses && setFormateurCourses(r.data.courses));
      load("apprenants", adminApi.listAcademyEnrollments("ALL"), (r) => {
        if (r.data?.enrollments) setFormateurStudents(r.data.enrollments.map(studentRow));
      });
    }

    const loadVendorProducts = () =>
      load("produits", vendorApi.listProducts(), (r) => r.data?.products && setVendeurProducts(r.data.products));

    if (role === "VENDEUR") {
      load("commandes", vendorApi.listOrders(), (r) => r.data?.orders && setVendeurOrders(r.data.orders));
      loadVendorProducts();
    }

    if (role === "FORMATEUR") {
      load("formations", trainerApi.listCourses(), (r) => r.data?.courses && setFormateurCourses(r.data.courses));
      load("apprenants", trainerApi.listStudents(), (r) => {
        if (r.data?.enrollments) setFormateurStudents(r.data.enrollments.map(studentRow));
      });
    }

    const handleProductSync = (e: any) => {
      if (e?.detail) {
        setVendeurProducts((prev) => [e.detail, ...prev.filter((p) => p.id !== e.detail.id)]);
      } else if (role === "VENDEUR") {
        loadVendorProducts();
      }
    };

    window.addEventListener("sat_product_published", handleProductSync);
    window.addEventListener("sat_products_updated", handleProductSync);
    return () => {
      alive = false;
      window.removeEventListener("sat_product_published", handleProductSync);
      window.removeEventListener("sat_products_updated", handleProductSync);
    };
  }, [role, attempt]);

  return {
    loadFailures,
    reload: () => setAttempt((n) => n + 1),
    adminUsers,
    setAdminUsers,
    adminPros,
    setAdminPros,
    adminProducts,
    setAdminProducts,
    adminOrders,
    setAdminOrders,
    vendeurProducts,
    setVendeurProducts,
    vendeurOrders,
    setVendeurOrders,
    formateurCourses,
    setFormateurCourses,
    formateurStudents,
    setFormateurStudents,
  };
}
