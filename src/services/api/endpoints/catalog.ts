/**
 * Lectures publiques du catalogue (boutique, academy, prestataires).
 * Les écritures et les espaces vendeur / formateur / prestataire relèvent des domaines (voir contract/endpoints.ts).
 */
import type { CourseDTO, ProductDTO, ProfessionalDTO } from "../contract/types";
import { request } from "../transport";

export const catalogApi = {
  listProducts() {
    return request<{ products: ProductDTO[] }>("GET", "/api/db/products");
  },
  listCourses() {
    return request<{ courses: CourseDTO[]; count?: number }>("GET", "/api/courses");
  },
  listProviders() {
    return request<{ providers: ProfessionalDTO[] }>("GET", "/api/db/providers");
  },
};
