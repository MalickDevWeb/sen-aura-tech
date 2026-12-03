/** Academy, formateur : ses formations. */
import { courseCreateSchema, courseUpdateSchema } from "../../../../contract/domains/academy.schemas";
import { audit, commit } from "../../db";
import { ok, type MockRoute } from "../../router";
import {
  applyCourseFields,
  courses,
  deleteCourse,
  instructorNameOf,
  isAdmin,
  newCourse,
  ownCourse,
  parse,
  toCourseDTO,
} from "./shared";

export const trainerCourseRoutes: MockRoute[] = [
  /* ---------------- Formateur : formations ---------------- */
  {
    method: "GET",
    path: "/api/trainer/courses",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const ownerId = isAdmin(ctx) ? ctx.query.get("ownerId") : ctx.user!.id;
      const list = courses(ctx)
        .filter((c) => !ownerId || c.ownerId === ownerId)
        .map((c) => toCourseDTO(c, ctx.db, true))
        .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
      return ok({ courses: list, count: list.length });
    },
  },
  {
    method: "POST",
    path: "/api/trainer/courses",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const v = parse(courseCreateSchema, ctx.body);
      if ("error" in v) return v.error;
      const owner = ctx.user!;
      const course = newCourse(owner.id, instructorNameOf(ctx.db, owner));
      applyCourseFields(course, v.data);
      ctx.db.courses.unshift(course);
      audit(owner.id, "COURSE_CREATED", course.id, course.title);
      commit();
      return ok({ course: toCourseDTO(course, ctx.db, true) }, 201);
    },
  },
  {
    method: "PUT",
    path: "/api/trainer/courses/:id",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const found = ownCourse(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      const v = parse(courseUpdateSchema, ctx.body);
      if ("error" in v) return v.error;
      applyCourseFields(found.course, v.data);
      audit(ctx.user!.id, "COURSE_UPDATED", found.course.id, Object.keys(v.data).join(","));
      commit();
      return ok({ course: toCourseDTO(found.course, ctx.db, true) });
    },
  },
  {
    method: "DELETE",
    path: "/api/trainer/courses/:id",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const found = ownCourse(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      return deleteCourse(ctx, found.course);
    },
  },
];
