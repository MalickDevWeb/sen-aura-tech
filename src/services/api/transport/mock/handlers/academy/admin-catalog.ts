/** Academy, administration : catalogue. */
import { adminCourseCreateSchema, courseUpdateSchema } from "../../../../contract/domains/academy.schemas";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  applyCourseFields,
  courses,
  deleteCourse,
  instructorNameOf,
  newCourse,
  ownCourse,
  parse,
  toCourseDTO,
} from "./shared";
import { COURSE_ARCHIVED, isArchived } from "./course-state";

export const adminCatalogRoutes: MockRoute[] = [
  /* ---------------- Admin : catalogue ---------------- */
  {
    method: "POST",
    path: "/api/courses",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const v = parse(adminCourseCreateSchema, ctx.body);
      if ("error" in v) return v.error;
      const owner = v.data.ownerId ? ctx.db.users.find((u) => u.id === v.data.ownerId) : undefined;
      if (v.data.ownerId && !owner) return fail(404, "Formateur introuvable.");
      const course = newCourse(owner?.id || ctx.user!.id, instructorNameOf(ctx.db, owner));
      applyCourseFields(course, v.data);
      ctx.db.courses.unshift(course);
      audit(ctx.user!.id, "COURSE_CREATED", course.id, course.title);
      commit();
      return ok({ course: toCourseDTO(course, ctx.db, true) }, 201);
    },
  },
  {
    method: "PUT",
    path: "/api/courses/:id",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const found = ownCourse(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      if (isArchived(found.course)) return fail(409, COURSE_ARCHIVED);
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
    path: "/api/courses/:id",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const found = ownCourse(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      return deleteCourse(ctx, found.course);
    },
  },
];
