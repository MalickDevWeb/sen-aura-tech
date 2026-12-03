/** Vérification publique des certificats SEN AURA Academy (domaine c). Voir contract/domains/academy.ts. */
import type { VerifiedCertificateDTO } from "../contract/domains/academy";
import { request } from "../transport";

export type { VerifiedCertificateDTO } from "../contract/domains/academy";

export const certificatesApi = {
  /** GET /api/certificates/verify/:id — 200 { valid, certificate } ; 404 si aucun certificat sous ce numéro. */
  verify(certificateId: string) {
    return request<{ valid: boolean; certificate?: VerifiedCertificateDTO }>(
      "GET",
      `/api/certificates/verify/${encodeURIComponent(certificateId)}`,
    );
  },
};
