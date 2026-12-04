/**
 * Faux serveur — candidatures (api/contracts/v1/contenu.yaml) : dépôt public (vivier, offre, bénévolat,
 * participation ; unique par e-mail ET cible, un nouveau dépôt met à jour sans toucher au statut ni à la note),
 * et pour l'équipe (contenu.talents) : liste filtrée paginée, détail, décision (cvLifecycle).
 */
import {
  CV_PAGE_SIZE,
  CV_PURPOSES,
  CV_STATUSES,
  CV_STATUS_LABELS,
  RECRUITMENT_MSG,
  checkCvTransition,
  cvTarget,
  isOfferOpen,
} from "@/domains/contenu";
import { cvDecisionSchema, cvSubmissionSchema } from "../../../../contract/domains/recrutement";
import { audit, commit } from "../../db";
import { fail, ok, type MockContext, type MockRoute } from "../../router";
import { byNewest, nextNumber, parse } from "../quotes/shared";
import { closedFilter } from "./offers";
import { cvRows, purposeOf, recruitment, statusOf, toCvDTO, type CvRow } from "./store";

const ADMIN = "/api/v1/contenu/admin/candidatures-cv";

/** Filtres de la liste : valeurs lues, ou le nom du premier filtre invalide. */
function readFilters(ctx: MockContext) {
  const purpose = closedFilter(ctx, "purpose", CV_PURPOSES);
  const status = closedFilter(ctx, "status", CV_STATUSES);
  const q = (ctx.query.get("q") || "").trim().toLowerCase();
  const offerId = ctx.query.get("offerId") || undefined;
  const pageRaw = ctx.query.get("page");
  const page = pageRaw ? Number(pageRaw) : 1;
  const checks: [name: string, bad: boolean][] = [
    ["q", q.length > 60],
    ["purpose", purpose === null],
    ["status", status === null],
    ["offerId", !!offerId && !/^OFR-[A-Z0-9-]{1,30}$/.test(offerId)],
    ["page", !Number.isInteger(page) || page < 1],
  ];
  const invalid = checks.find(([, bad]) => bad)?.[0] ?? null;
  return { invalid, q, purpose, status, offerId, page };
}

function findCv(ctx: MockContext) {
  return cvRows(recruitment(ctx.db)).find((c) => c.id === ctx.params.id);
}

export const submissionRoutes: MockRoute[] = [
  {
    method: "POST",
    path: "/api/community/cv-submission",
    auth: "public",
    handler: (ctx) => {
      const parsed = parse(cvSubmissionSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const d = recruitment(ctx.db);
      const purpose = v.purpose ?? "CANDIDATURE_SPONTANEE";
      const offer = v.offerId ? d.recruitmentOffers.find((o) => o.id === v.offerId) : undefined;
      if (v.offerId && (!offer || offer.status === "BROUILLON")) return fail(404, RECRUITMENT_MSG.offerNotFound);
      if (offer && !isOfferOpen(offer)) return fail(409, RECRUITMENT_MSG.offerClosed);
      const now = new Date().toISOString();
      const cvUrl = v.cvUrl && v.cvUrl.length <= 2048 ? v.cvUrl : v.cvUrl ? "(fichier local — mode démo)" : undefined;
      const target = cvTarget(purpose, v.offerId);
      const rows = cvRows(d);
      const existing = rows.find((c) => c.email === v.email && cvTarget(purposeOf(c), c.offerId) === target);
      const fields = { ...v, purpose, offerTitle: offer?.title };
      if (existing) {
        // Même e-mail, même cible : informations remplacées ; statut, note et décision conservés.
        Object.assign(existing, fields, {
          cvUrl: cvUrl ?? existing.cvUrl,
          userId: ctx.user?.id ?? existing.userId,
          updatedAt: now,
        });
        commit();
        // Toujours 201 (contrat : un seul statut de succès) ; `updated: true` signale la mise à jour.
        return ok({ submissionId: existing.id, updated: true }, 201);
      }
      const row = {
        ...fields,
        id: nextNumber(
          "CV",
          rows.map((c) => c.id),
        ),
        cvUrl,
        userId: ctx.user?.id,
        status: "NOUVELLE",
        createdAt: now,
      } as CvRow;
      rows.unshift(row);
      commit();
      return ok({ submissionId: row.id }, 201);
    },
  },
  {
    method: "GET",
    path: ADMIN,
    auth: ["ADMIN"],
    handler: (ctx) => {
      const f = readFilters(ctx);
      if (f.invalid) return fail(400, RECRUITMENT_MSG.invalidFilter(f.invalid));
      const matches = cvRows(recruitment(ctx.db))
        .filter(
          (c) =>
            (!f.purpose || purposeOf(c) === f.purpose) &&
            (!f.status || statusOf(c) === f.status) &&
            (!f.offerId || c.offerId === f.offerId) &&
            (!f.q || `${c.fullName} ${c.email} ${c.speciality}`.toLowerCase().includes(f.q)),
        )
        .sort(byNewest);
      const page = Math.min(f.page, Math.max(1, Math.ceil(matches.length / CV_PAGE_SIZE)));
      const submissions = matches.slice((page - 1) * CV_PAGE_SIZE, page * CV_PAGE_SIZE).map(toCvDTO);
      return ok({ submissions, total: matches.length, page, pageSize: CV_PAGE_SIZE });
    },
  },
  {
    method: "GET",
    path: `${ADMIN}/:id`,
    auth: ["ADMIN"],
    handler: (ctx) => {
      const cv = findCv(ctx);
      return cv ? ok({ submission: toCvDTO(cv) }) : fail(404, RECRUITMENT_MSG.cvNotFound);
    },
  },
  {
    method: "PUT",
    path: `${ADMIN}/:id/statut`,
    auth: ["ADMIN"],
    handler: (ctx) => {
      const cv = findCv(ctx);
      if (!cv) return fail(404, RECRUITMENT_MSG.cvNotFound);
      const parsed = parse(cvDecisionSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const { status, internalNote } = parsed.data;
      const refused = checkCvTransition(statusOf(cv), status);
      if (refused) return fail(409, refused);
      const now = new Date().toISOString();
      Object.assign(cv, { status, decidedAt: now, decidedBy: ctx.user!.id, updatedAt: now });
      // Note absente : inchangée ; vide : effacée.
      if (internalNote !== undefined) cv.internalNote = internalNote || undefined;
      audit(ctx.user!.id, "CV_DECISION", cv.id, `${cv.id} · ${CV_STATUS_LABELS[status]}`);
      commit();
      return ok({ submission: toCvDTO(cv) });
    },
  },
];
