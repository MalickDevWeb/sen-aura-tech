/**
 * Lectures publiques du catalogue (boutique, academy, prestataires).
 * Les écritures et les espaces vendeur / formateur / prestataire relèvent des domaines (voir contract/endpoints.ts).
 */
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toProduct, toProfessional } from "../mappers/shop";
import { toCourse } from "../mappers/academy";

export const catalogApi = {
  listProducts() {
    return mapped(request("GET", "/api/db/products"), shape({ products: f.list(toProduct) }));
  },
  listCourses() {
    return mapped(request("GET", "/api/courses"), shape({ courses: f.list(toCourse), count: f.optNum() }));
  },
  listProviders() {
    return mapped(request("GET", "/api/db/providers"), shape({ providers: f.list(toProfessional) }));
  },
};
