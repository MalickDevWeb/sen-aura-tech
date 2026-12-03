/** Support : tickets, messages et statuts. */
import type { PoleType, TicketDTO } from "../../../../contract/types";
import {
  ticketCreateSchema,
  ticketMessageSchema,
  ticketStatusSchema,
  type SupportTicketDTO,
} from "../../../../contract/domains/quotes";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { POLE_SET, byNewest, isAdmin, nextNumber, parse } from "./shared";

export const ticketsRoutes: MockRoute[] = [
  /* ================= Tickets ================= */
  {
    method: "GET",
    path: "/api/tickets",
    auth: "user",
    handler: (ctx) => {
      const tickets = (ctx.db.tickets as SupportTicketDTO[])
        .filter((t) => isAdmin(ctx) || t.userId === ctx.user!.id)
        .slice()
        .sort(byNewest);
      return ok({ tickets, count: tickets.length });
    },
  },
  {
    method: "POST",
    path: "/api/tickets",
    auth: "user",
    handler: (ctx) => {
      const parsed = parse(ticketCreateSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const user = ctx.user!;
      const now = new Date().toISOString();
      const ticket: SupportTicketDTO = {
        id: nextNumber(
          "TCK",
          ctx.db.tickets.map((t) => t.id),
        ),
        userId: user.id,
        userName: user.fullName,
        userPhone: user.phone,
        subject: v.subject,
        category: v.category,
        pole: (v.category && POLE_SET.has(v.category) ? v.category : "SOLUTIONS_NUMERIQUES") as PoleType,
        priority: v.priority || "Moyenne",
        status: "OUVERT",
        messages: [{ sender: user.fullName, text: v.description, timestamp: now }],
        createdAt: now,
        updatedAt: now,
      };
      ctx.db.tickets.unshift(ticket);
      audit(user.id, "TICKET_CREATED", ticket.id);
      commit();
      return ok({ ticket }, 201);
    },
  },
  {
    method: "POST",
    path: "/api/tickets/:id/messages",
    auth: "user",
    handler: (ctx) => {
      const ticket = ctx.db.tickets.find((t) => t.id === ctx.params.id) as SupportTicketDTO | undefined;
      if (!ticket) return fail(404, "Ticket introuvable.");
      if (!isAdmin(ctx) && ticket.userId !== ctx.user!.id) return fail(403, "Ce ticket ne vous appartient pas.");
      if (ticket.status === "RESOLU") return fail(409, "Ce ticket est résolu. Ouvrez une nouvelle demande si besoin.");
      const parsed = parse(ticketMessageSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const now = new Date().toISOString();
      const sender = isAdmin(ctx) && ticket.userId !== ctx.user!.id ? "Support SEN AURA TECH" : ctx.user!.fullName;
      ticket.messages.push({ sender, text: parsed.data.text, timestamp: now });
      if (sender === "Support SEN AURA TECH") ticket.status = "EN_COURS";
      ticket.updatedAt = now;
      commit();
      return ok({ ticket });
    },
  },
  {
    method: "PUT",
    path: "/api/tickets/:id/status",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const ticket = ctx.db.tickets.find((t) => t.id === ctx.params.id) as SupportTicketDTO | undefined;
      if (!ticket) return fail(404, "Ticket introuvable.");
      const parsed = parse(ticketStatusSchema, ctx.body);
      if (parsed.error) return parsed.error;
      ticket.status = parsed.data.status as TicketDTO["status"];
      ticket.updatedAt = new Date().toISOString();
      audit(
        ctx.user!.id,
        "TICKET_STATUS",
        ticket.id,
        `${ticket.id} · ${({ OUVERT: "Ouvert", EN_COURS: "En cours", RESOLU: "Résolu" } as Record<string, string>)[ticket.status] ?? ticket.status}`,
      );
      commit();
      return ok({ ticket });
    },
  },
];
