/**
 * Barèmes datés de l'administration (contrat : contract/domains/baremes.ts, routes v1, ADMIN).
 * Chaque barème : `list()` = historique des versions (plus récentes d'abord), `publish()` = nouvelle version.
 * Réponses passées par ../mappers/baremes.ts.
 */
import type {
  BaremeAcademyDTO,
  BaremeAcademyInput,
  BaremeCommissionDTO,
  BaremeCommissionInput,
  BaremeFiscalDTO,
  BaremeFiscalInput,
  BaremePartenaireDTO,
  BaremePartenaireInput,
  BaremeReversementDTO,
  BaremeReversementInput,
  PayoutOrigin,
  TarifFormuleDTO,
  TarifFormuleInput,
} from "../contract/domains/baremes.schemas";
import { request } from "../transport";
import { f, mapped, shape, type Mapper } from "../mappers/core";
import {
  toBaremeAcademy,
  toBaremeCommission,
  toBaremeFiscal,
  toBaremePartenaire,
  toBaremeReversement,
  toTarifFormule,
} from "../mappers/baremes";

const BAREME_KEYS = { many: "baremes", one: "bareme" };

/** Lecture et publication d'un barème : réponses `{ baremes }` / `{ bareme }` (tarifs : `{ tariffs }` / `{ tariff }`). */
function scaleApi<T, I>(path: string, item: Mapper<T>, keys = BAREME_KEYS) {
  const many = shape({ items: f.list(item).from(keys.many) });
  const one = shape({ item: f.obj(item).from(keys.one) });
  return {
    list: (query?: Record<string, string | undefined>) => mapped(request("GET", path, { query }), many),
    publish: (input: I) => mapped(request("POST", path, { body: input }), one),
  };
}

const reversement = scaleApi<BaremeReversementDTO, BaremeReversementInput>(
  "/api/v1/paiements/admin/baremes-reversement",
  toBaremeReversement,
);
const tarifs = scaleApi<TarifFormuleDTO, TarifFormuleInput>(
  "/api/v1/abonnements/admin/tarifs-formules",
  toTarifFormule,
  { many: "tariffs", one: "tariff" },
);

export const baremesApi = {
  reversement: {
    /** Toutes les origines, ou une seule. */
    list: (origin?: PayoutOrigin) => reversement.list({ origin }),
    publish: reversement.publish,
  },
  academy: scaleApi<BaremeAcademyDTO, BaremeAcademyInput>("/api/v1/academy/admin/baremes-academy", toBaremeAcademy),
  commission: scaleApi<BaremeCommissionDTO, BaremeCommissionInput>(
    "/api/v1/ambassadeurs/admin/baremes-commission",
    toBaremeCommission,
  ),
  partenaire: scaleApi<BaremePartenaireDTO, BaremePartenaireInput>(
    "/api/v1/partenaires/admin/baremes-partenaire",
    toBaremePartenaire,
  ),
  fiscal: scaleApi<BaremeFiscalDTO, BaremeFiscalInput>("/api/v1/documents/admin/baremes-fiscaux", toBaremeFiscal),
  tarifs: {
    /** Toutes les formules, ou une seule. */
    list: (planId?: string) => tarifs.list({ planId }),
    publish: tarifs.publish,
  },
};
