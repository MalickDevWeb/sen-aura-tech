/**
 * Données partagées par les espaces du tableau de bord, chargées selon le rôle actif
 * via les fonctions typées de `@/services/api/endpoints/*` (jamais `fetch`) :
 *  - ADMIN     : comptes, prestataires, catalogue, commandes, formations (brouillons compris), apprenants ;
 *  - VENDEUR   : SES produits et les commandes contenant ses produits ;
 *  - FORMATEUR : SES formations et SES apprenants.
 * (L'espace Pro charge lui-même ses réservations et missions.)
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
  createdAt: string;
}) => ({
  id: e.id,
  name: e.studentName,
  phone: e.phone || "",
  course: e.courseTitle,
  progress: e.progressPercent,
  certificateId: e.certificateId,
  date: new Date(e.createdAt).toLocaleDateString("fr-FR"),
});

export function useDashboardData(role: string) {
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
    const set =
      <T>(setter: (v: T) => void) =>
      (v: T) => {
        if (alive) setter(v);
      };

    if (role === "ADMIN") {
      void adminApi.listUsers().then((res) => {
        if (res.ok && res.data?.users) set(setAdminUsers)(res.data.users.map((u) => ({ ...u, name: u.fullName })));
      });
      // Catalogue déjà lu par le store au démarrage : on le reprend au lieu de le redemander au serveur.
      if (sessionData.providers.length) setAdminPros(sessionData.providers);
      else
        void catalogApi.listProviders().then((res) => {
          if (res.ok && res.data?.providers) set(setAdminPros)(res.data.providers);
        });
      if (sessionData.products.length) setAdminProducts(sessionData.products);
      else
        void catalogApi.listProducts().then((res) => {
          if (res.ok && res.data?.products) set(setAdminProducts)(res.data.products);
        });
      void shopApi.adminListOrders().then((res) => {
        if (res.ok && res.data?.orders) set(setAdminOrders)(res.data.orders);
      });
      void adminCoursesApi.list().then((res) => {
        if (res.ok && res.data?.courses) set(setFormateurCourses)(res.data.courses);
      });
      void adminApi.listAcademyEnrollments("ALL").then((res) => {
        if (res.ok && res.data?.enrollments) set(setFormateurStudents)(res.data.enrollments.map(studentRow));
      });
    }

    const loadVendorProducts = () => {
      void vendorApi.listProducts().then((res) => {
        if (res.ok && res.data?.products) set(setVendeurProducts)(res.data.products);
      });
    };

    if (role === "VENDEUR") {
      void vendorApi.listOrders().then((res) => {
        if (res.ok && res.data?.orders) set(setVendeurOrders)(res.data.orders);
      });
      loadVendorProducts();
    }

    if (role === "FORMATEUR") {
      void trainerApi.listCourses().then((res) => {
        if (res.ok && res.data?.courses) set(setFormateurCourses)(res.data.courses);
      });
      void trainerApi.listStudents().then((res) => {
        if (res.ok && res.data?.enrollments) set(setFormateurStudents)(res.data.enrollments.map(studentRow));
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
  }, [role]);

  return {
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
