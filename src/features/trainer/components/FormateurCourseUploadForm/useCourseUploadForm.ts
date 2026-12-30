/** État + soumission du formulaire de formation (création ou modification). */
import type React from "react";
import { useState } from "react";
import type { PublishStatus } from "@/shared/components/PublishingProcessModal";
import { useValidatedForm } from "@/shared/validation";
import { courseCreateSchema } from "@/services/api/contract/domains/academy.schemas";
import { trainerApi } from "@/services/api/endpoints/trainer";
import { coursePrice, courseCover, courseVideo, normalizeCourse } from "../../utils/courseHelpers";
import { COURSE_CATEGORIES, LEVELS } from "./constants";

export function useCourseUploadForm(course: any, onCourseCreated: (course: any) => void) {
  const editing = !!course?.id;
  const initialVideo = courseVideo(course);
  const initialCover = courseCover(course);

  const [mediaType, setMediaType] = useState<"image" | "video">(initialVideo && !initialCover ? "video" : "image");
  const [mainMediaUrl, setMainMediaUrl] = useState<string>(
    (initialVideo && !initialCover ? initialVideo : initialCover) || "",
  );
  const [attachments, setAttachments] = useState<string[]>(
    Array.isArray(course?.attachmentImages) ? course.attachmentImages.slice(0, 3) : [],
  );
  const [title, setTitle] = useState<string>(course?.title || "");
  const [category, setCategory] = useState<string>(course?.category || COURSE_CATEGORIES[0]);
  const [level, setLevel] = useState<string>(course?.level || LEVELS[0]);
  const [duration, setDuration] = useState<string>(course?.duration || "");
  const [startAt, setStartAt] = useState<string>(course?.startAt?.slice(0, 10) || "");
  const [price, setPrice] = useState<string>(course ? String(coursePrice(course)) : "");
  const [description, setDescription] = useState<string>(course?.description || "");
  const [curriculum, setCurriculum] = useState<string[]>(
    Array.isArray(course?.curriculum) ? course.curriculum.map(String) : [],
  );
  const [status, setStatus] = useState<string>(course?.status === "BROUILLON" ? "BROUILLON" : "PUBLIE");

  const { errors, submit, clearError, setServerErrors } = useValidatedForm(courseCreateSchema);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [publish, setPublish] = useState<{ open: boolean; status: PublishStatus; error?: string }>({
    open: false,
    status: "publishing",
  });

  const reset = () => {
    setMainMediaUrl("");
    setAttachments([]);
    setTitle("");
    setDuration("");
    setStartAt("");
    setPrice("");
    setDescription("");
    setCurriculum([]);
    setStatus("PUBLIE");
  };

  const handleSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setFormError("");
    const values = {
      title,
      category,
      level,
      description,
      duration,
      startAt,
      priceFCFA: price === "" ? undefined : price,
      mediaType,
      mainMediaUrl,
      attachmentImages: attachments.filter(Boolean),
      curriculum,
      status,
    };
    void submit(
      values,
      async (payload) => {
        setSaving(true);
        if (!editing) setPublish({ open: true, status: "publishing" });
        const r = editing ? await trainerApi.updateCourse(course.id, payload) : await trainerApi.createCourse(payload);
        setSaving(false);

        if (!r.ok || !r.data?.course) {
          if (r.data?.fieldErrors) setServerErrors(r.data.fieldErrors);
          const message = r.error || "La formation n'a pas pu être enregistrée.";
          // 403 profil formateur non actif : rien n'est créé ni publié, le brouillon saisi reste dans le formulaire.
          if (editing || r.status === 403) {
            setPublish({ open: false, status: "publishing" });
            setFormError(message);
          } else setPublish({ open: true, status: "error", error: message });
          return;
        }
        onCourseCreated(normalizeCourse(r.data.course));
        if (!editing) setPublish({ open: true, status: "success" });
      },
      ev.currentTarget,
    );
  };

  const fieldError = (name: string) => errors[name] || undefined;
  const change =
    (name: string, set: (v: string) => void) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      set(e.target.value);
      clearError(name);
    };

  return {
    editing,
    mediaType,
    setMediaType,
    mainMediaUrl,
    setMainMediaUrl,
    attachments,
    setAttachments,
    title,
    setTitle,
    category,
    setCategory,
    level,
    setLevel,
    duration,
    setDuration,
    startAt,
    setStartAt,
    price,
    setPrice,
    description,
    setDescription,
    curriculum,
    setCurriculum,
    status,
    setStatus,
    clearError,
    formError,
    setFormError,
    saving,
    publish,
    setPublish,
    reset,
    handleSubmit,
    fieldError,
    change,
    previewPrice: Number(price) || 0,
  };
}

export type CourseUploadFormState = ReturnType<typeof useCourseUploadForm>;
