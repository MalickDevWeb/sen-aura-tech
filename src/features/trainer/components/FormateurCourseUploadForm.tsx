/**
 * Publier / modifier un module de formation.
 *   - création : POST /api/trainer/courses ; modification : PUT /api/trainer/courses/:id (via `trainerApi`)
 *   - validation : `courseCreateSchema` (contract/domains/academy.schemas.ts), le même schéma que le faux serveur ;
 *     les erreurs 400 du serveur (`fieldErrors`) s'affichent sous les champs.
 *   - médias : CloudinaryDropzone partagé (bannière ou vidéo démo + 3 supports)
 *   - même structure que le formulaire produit vendeur (FormSection, PublishingProcessModal).
 */
import React, { useState } from "react";
import { Clock, GraduationCap, Image as ImageIcon, Send, Video } from "lucide-react";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import PublishingProcessModal, { PublishStatus } from "@/shared/components/PublishingProcessModal";
import { formatCurrency } from "@/config/constants";
import { Card, Chips, Input, Select, Textarea, Button, Notice } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { COURSE_LEVELS, courseCreateSchema } from "@/services/api/contract/domains/academy.schemas";
import { trainerApi } from "@/services/api/endpoints/trainer";
import { coursePrice, courseCover, courseVideo, normalizeCourse } from "../utils/courseHelpers";
import { FormSection, MediaThumb, TagListInput } from "@/shared/components/workspace/SpaceKit";

interface FormateurCourseUploadFormProps {
  /** Appelé avec la formation confirmée par le serveur */
  onCourseCreated: (course: any) => void;
  onCancel?: () => void;
  currency?: "FCFA" | "EUR";
  /** Formation existante à modifier (sinon : création) */
  course?: any;
}

const COURSE_CATEGORIES = [
  "Énergie Solaire & Pompage",
  "IA & Data Science",
  "Sécurité SI & Vidéosurveillance",
  "Réseaux, Fibre & Télécoms",
  "Développement Web & Mobile",
  "Domotique & IoT Connecté",
  "Climatisation & Froid Solaire",
  "Projets IT & Entrepreneuriat",
];

const LEVELS: string[] = [...COURSE_LEVELS];

export const FormateurCourseUploadForm: React.FC<FormateurCourseUploadFormProps> = ({
  onCourseCreated,
  onCancel,
  currency = "FCFA",
  course,
}) => {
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

  const withCurrent = (list: string[], v: string) =>
    (list.includes(v) ? list : [v, ...list]).map((x) => ({ value: x, label: x }));

  const reset = () => {
    setMainMediaUrl("");
    setAttachments([]);
    setTitle("");
    setDuration("");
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
          if (editing) setFormError(message);
          else setPublish({ open: true, status: "error", error: message });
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

  const previewPrice = Number(price) || 0;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError && (
        <Notice tone="error" onClose={() => setFormError("")}>
          {formError}
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <FormSection step={1} title="Le module" description="Titre, pôle et niveau tels qu'affichés sur l'Academy.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                className="sm:col-span-2"
                label="Titre de la formation"
                name="title"
                required
                maxLength={160}
                value={title}
                onChange={change("title", setTitle)}
                placeholder="Ex. Dimensionnement d'une installation solaire autonome"
                error={fieldError("title")}
              />
              <Select
                label="Pôle / spécialité"
                name="category"
                value={category}
                onChange={change("category", setCategory)}
                options={withCurrent(COURSE_CATEGORIES, category)}
                error={fieldError("category")}
              />
              <Select
                label="Niveau"
                name="level"
                value={level}
                onChange={change("level", setLevel)}
                options={withCurrent(LEVELS, level)}
                error={fieldError("level")}
              />
              <Textarea
                className="sm:col-span-2"
                label="Programme & objectifs"
                name="description"
                rows={4}
                maxLength={5000}
                value={description}
                onChange={change("description", setDescription)}
                placeholder="Compétences acquises, prérequis, travaux pratiques…"
                error={fieldError("description")}
              />
              <div className="sm:col-span-2">
                <TagListInput
                  label="Modules (dans l'ordre)"
                  values={curriculum}
                  onChange={(v) => {
                    setCurriculum(v);
                    clearError("curriculum");
                  }}
                  placeholder="Ex. Dimensionner les panneaux"
                />
                {fieldError("curriculum") && (
                  <p className="mt-1.5 text-[12.5px] text-danger-500">{fieldError("curriculum")}</p>
                )}
              </div>
            </div>
          </FormSection>

          <FormSection
            step={2}
            title="Bannière ou vidéo de présentation"
            description="Un média principal obligatoire, puis jusqu'à 3 supports (extraits, syllabus…)."
            aside={
              <Chips
                items={[
                  { id: "image", label: "Bannière", icon: <ImageIcon className="h-4 w-4" /> },
                  { id: "video", label: "Vidéo", icon: <Video className="h-4 w-4" /> },
                ]}
                value={mediaType}
                onChange={(v) => setMediaType(v as "image" | "video")}
              />
            }
          >
            <CloudinaryDropzone
              id="formateur-main-media-dropzone"
              value={mainMediaUrl}
              onChange={(url) => {
                setMainMediaUrl(url);
                clearError("mainMediaUrl");
              }}
              folder="sen_aura_academy_courses"
              acceptedTypes={mediaType}
              maxSizeMB={mediaType === "video" ? 50 : 10}
              label={
                mediaType === "video"
                  ? "Glissez-déposez la vidéo de présentation"
                  : "Glissez-déposez la bannière du cours"
              }
            />
            {fieldError("mainMediaUrl") && (
              <p className="mt-2 text-[12.5px] text-danger-500">{fieldError("mainMediaUrl")}</p>
            )}
            {fieldError("attachmentImages") && (
              <p className="mt-2 text-[12.5px] text-danger-500">{fieldError("attachmentImages")}</p>
            )}

            <p className="mb-2 mt-5 text-[13px] font-semibold text-navy-900">
              Supports complémentaires{" "}
              <span className="font-normal text-ink-500">({attachments.filter(Boolean).length}/3)</span>
            </p>
            <div className="grid max-w-md grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <CloudinaryDropzone
                  key={i}
                  id={`formateur-attachment-slot-${i}`}
                  compact
                  value={attachments[i] || ""}
                  onChange={(url) => {
                    const next = [...attachments];
                    if (url) next[i] = url;
                    else next.splice(i, 1);
                    setAttachments(next.filter(Boolean));
                  }}
                  folder="sen_aura_academy_attachments"
                  acceptedTypes="image"
                  maxSizeMB={10}
                  label={`Support ${i + 1}`}
                />
              ))}
            </div>
          </FormSection>

          <FormSection step={3} title="Durée & tarif">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Durée"
                name="duration"
                required
                maxLength={40}
                value={duration}
                onChange={change("duration", setDuration)}
                placeholder="Ex. 25 heures"
                error={fieldError("duration")}
              />
              <Input
                label="Frais d'inscription (FCFA)"
                name="priceFCFA"
                required
                type="number"
                inputMode="numeric"
                min={0}
                value={price}
                onChange={change("priceFCFA", setPrice)}
                placeholder="Ex. 75000"
                error={fieldError("priceFCFA")}
                hint={previewPrice > 0 && currency === "EUR" ? `≈ ${formatCurrency(previewPrice, "EUR")}` : undefined}
              />
              <Select
                className="sm:col-span-2"
                label="Publication"
                name="status"
                value={status}
                onChange={change("status", setStatus)}
                options={[
                  { value: "PUBLIE", label: "Publiée — visible sur l'Academy" },
                  { value: "BROUILLON", label: "Brouillon — visible uniquement dans mon espace" },
                ]}
                error={fieldError("status")}
              />
            </div>
          </FormSection>
        </div>

        <aside className="min-w-0 space-y-3 xl:sticky xl:top-24">
          <p className="text-[13px] font-semibold text-ink-600">Aperçu de la fiche Academy</p>
          <Card padding="none" className="overflow-hidden">
            <div className="flex aspect-video items-center justify-center bg-ink-50">
              {mainMediaUrl ? (
                mediaType === "video" ? (
                  <video src={mainMediaUrl} className="h-full w-full object-cover" controls playsInline />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mainMediaUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                )
              ) : (
                <MediaThumb alt="Aucun média" size={56} />
              )}
            </div>
            <div className="space-y-1.5 p-4">
              <p className="text-[12px] font-semibold text-gold-700">
                {category} · {level}
              </p>
              <p className="text-[15px] font-bold leading-snug text-navy-900">{title || "Titre de la formation"}</p>
              {description && <p className="line-clamp-2 text-[13px] text-ink-600">{description}</p>}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-[12.5px] text-ink-600">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {duration || "—"}
                </span>
                <span className="text-[16px] font-extrabold text-navy-900">
                  {price === "" ? "—" : previewPrice === 0 ? "Gratuit" : formatCurrency(previewPrice, currency)}
                </span>
              </div>
            </div>
          </Card>
        </aside>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-ink-100 pt-5 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            Annuler
          </Button>
        )}
        <Button
          type="submit"
          variant="secondary"
          loading={saving}
          icon={editing ? <Send className="h-4 w-4" /> : <GraduationCap className="h-4 w-4" />}
        >
          {editing
            ? "Enregistrer les modifications"
            : status === "PUBLIE"
              ? "Publier la formation"
              : "Enregistrer le brouillon"}
        </Button>
      </div>

      {!editing && (
        <PublishingProcessModal
          isOpen={publish.open}
          status={publish.status}
          error={publish.error}
          onClose={() => {
            const done = publish.status === "success";
            setPublish({ open: false, status: "publishing" });
            if (done) reset();
          }}
          productData={{
            title: title.trim() || "Nouvelle formation",
            category,
            priceFCFA: Number(price),
            mainMediaUrl,
            mediaType,
            type: "course",
          }}
          viewLabel="Voir mes formations"
          onViewProduct={() => {
            setPublish({ open: false, status: "publishing" });
            reset();
            onCancel?.();
          }}
        />
      )}
    </form>
  );
};

export default FormateurCourseUploadForm;
