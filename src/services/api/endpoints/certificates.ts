/** Vérification publique des certificats SEN AURA Academy (domaine c). Voir contract/domains/academy.ts. */
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toVerifiedCertificate } from "../mappers/academy";

export type { VerifiedCertificateDTO } from "../contract/domains/academy";

export const certificatesApi = {
  /**
   * GET /api/certificates/verify/:id — 200 { valid, certificate } ; 404 si aucun certificat sous ce numéro.
   * `valid` illisible ou absent → faux : un certificat n'est jamais déclaré authentique par défaut.
   */
  verify(certificateId: string) {
    return mapped(
      request("GET", `/api/certificates/verify/${encodeURIComponent(certificateId)}`),
      shape({ valid: f.bool(false), certificate: f.optObj(toVerifiedCertificate) }),
    );
  },
};
