/** Prestataire pro : réalisations publiées. */
import { WORKSPACE_LIMITS, portfolioSchema, portfolioUpdateSchema } from "../../../../contract/domains/workspace";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  PRO,
  type WsPortfolio,
  byDateDesc,
  guardActivePro,
  isAdmin,
  ownPortfolioItem,
  parseBody,
  portfolioOf,
  providerOfUser,
  providersOf,
  toPortfolioDTO,
  withSeed,
} from "./shared";

export const proPortfolioRoutes: MockRoute[] = [
  /* ---------- Portfolio ---------- */
  {
    method: "GET",
    path: "/api/pro/portfolio",
    auth: "user",
    handler: withSeed((ctx) => {
      const me = ctx.user!;
      const requested = (ctx.query.get("proId") || "").trim();
      const targetUserId =
        !requested || requested === me.id
          ? me.id
          : providersOf(ctx.db).find((p) => p.id === requested)?.userId || requested;
      if (targetUserId === me.id) {
        if (ctx.session?.role !== "PROFESSIONAL" && !isAdmin(ctx)) return fail(403, "Accès réservé aux prestataires.");
        const denied = guardActivePro(ctx);
        if (denied) return denied;
        const portfolio = portfolioOf(ctx.db)
          .filter((p) => p.proUserId === me.id)
          .sort(byDateDesc)
          .map((p) => toPortfolioDTO(ctx.db, p));
        return ok({ portfolio });
      }
      if (!ctx.db.users.some((u) => u.id === targetUserId)) return fail(404, "Prestataire introuvable.");
      const portfolio = portfolioOf(ctx.db)
        .filter((p) => p.proUserId === targetUserId && (isAdmin(ctx) || p.isActive !== false))
        .sort(byDateDesc)
        .map((p) => toPortfolioDTO(ctx.db, p));
      return ok({ portfolio });
    }),
  },
  {
    method: "POST",
    path: "/api/pro/portfolio",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const parsed = parseBody(portfolioSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      const me = ctx.user!;
      if (portfolioOf(ctx.db).filter((p) => p.proUserId === me.id).length >= WORKSPACE_LIMITS.maxPortfolioItems) {
        return fail(
          409,
          `Limite de ${WORKSPACE_LIMITS.maxPortfolioItems} réalisations atteinte : supprimez-en une avant d'en publier une nouvelle.`,
        );
      }
      const d = parsed.data;
      const now = new Date().toISOString();
      const item: WsPortfolio = {
        id: newId("PF"),
        proUserId: me.id,
        title: d.title,
        description: d.description || "",
        category: providerOfUser(ctx.db, me.id)?.category || d.specialty || "",
        specialty: d.specialty || undefined,
        location: d.location,
        estimatedCostFCFA: d.estimatedCostFCFA,
        executionTime: d.executionTime || undefined,
        guaranteePeriod: d.guaranteePeriod || undefined,
        mainMediaUrl: d.mainMediaUrl,
        mainMediaType: d.mainMediaType,
        galleryImages: d.galleryImages,
        isActive: d.isActive ?? true,
        completedAt: now,
        createdAt: now,
      };
      portfolioOf(ctx.db).unshift(item);
      audit(me.id, "PRO_PORTFOLIO_CREATE", item.id);
      commit();
      return ok({ portfolio: toPortfolioDTO(ctx.db, item) }, 201);
    }),
  },
  {
    method: "PUT",
    path: "/api/pro/portfolio/:id",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const found = ownPortfolioItem(ctx);
      if ("res" in found) return found.res;
      const parsed = parseBody(portfolioUpdateSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      const { item } = found;
      const d = parsed.data;
      if (d.title !== undefined) item.title = d.title;
      if (d.description !== undefined) item.description = d.description;
      if (d.specialty !== undefined) item.specialty = d.specialty || undefined;
      if (d.location !== undefined) item.location = d.location;
      if ("estimatedCostFCFA" in d) item.estimatedCostFCFA = d.estimatedCostFCFA;
      if (d.executionTime !== undefined) item.executionTime = d.executionTime || undefined;
      if (d.guaranteePeriod !== undefined) item.guaranteePeriod = d.guaranteePeriod || undefined;
      if (d.mainMediaUrl !== undefined) item.mainMediaUrl = d.mainMediaUrl;
      if (d.mainMediaType !== undefined) item.mainMediaType = d.mainMediaType;
      if (d.galleryImages !== undefined) item.galleryImages = d.galleryImages;
      if (d.isActive !== undefined) item.isActive = d.isActive;
      item.updatedAt = new Date().toISOString();
      audit(ctx.user!.id, "PRO_PORTFOLIO_UPDATE", item.id);
      commit();
      return ok({ portfolio: toPortfolioDTO(ctx.db, item) });
    }),
  },
  {
    method: "DELETE",
    path: "/api/pro/portfolio/:id",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const found = ownPortfolioItem(ctx);
      if ("res" in found) return found.res;
      ctx.db.portfolio = ctx.db.portfolio.filter((p) => p.id !== found.item.id);
      audit(ctx.user!.id, "PRO_PORTFOLIO_DELETE", found.item.id);
      commit();
      return ok({ deletedId: found.item.id });
    }),
  },
];
