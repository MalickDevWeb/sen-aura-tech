/**
 * Publier / modifier un module de formation.
 *   - création : POST /api/trainer/courses ; modification : PUT /api/trainer/courses/:id (via `trainerApi`)
 *   - validation : `courseCreateSchema` (contract/domains/academy.schemas.ts), mêmes règles que le backend ;
 *     les erreurs 400 du backend (`fieldErrors`) s'affichent sous les champs.
 *   - médias : CloudinaryDropzone partagé (bannière ou vidéo démo + 3 supports)
 *   - même structure que le formulaire produit vendeur (FormSection, PublishingProcessModal).
 */
import React from "react";
import { GraduationCap, Send } from "lucide-react";
import PublishingProcessModal from "@/shared/components/PublishingProcessModal";
import { Button, Notice } from "@/shared/ui";
import { useCourseUploadForm } from "./useCourseUploadForm";
import { CourseModuleSection } from "./CourseModuleSection";
import { CourseMediaSection } from "./CourseMediaSection";
import { CoursePricingSection } from "./CoursePricingSection";
import { CoursePreviewAside } from "./CoursePreviewAside";
import { CourseWhatsAppGroupSection } from "./CourseWhatsAppGroupSection";

export interface FormateurCourseUploadFormProps {
  /** Appelé avec la formation confirmée par le serveur */
  onCourseCreated: (course: any) => void;
  onCancel?: () => void;
  currency?: "FCFA" | "EUR";
  /** Formation existante à modifier (sinon : création) */
  course?: any;
  onWhatsAppGroupSaved?: (course: any) => void;
}

export const FormateurCourseUploadForm: React.FC<FormateurCourseUploadFormProps> = ({
  onCourseCreated,
  onCancel,
  currency = "FCFA",
  course,
  onWhatsAppGroupSaved,
}) => {
  const f = useCourseUploadForm(course, onCourseCreated);
  const { editing, saving, status, publish, setPublish, reset } = f;

  return (
    <form onSubmit={f.handleSubmit} noValidate className="space-y-5">
      {f.formError && (
        <Notice tone="error" onClose={() => f.setFormError("")}>
          {f.formError}
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <CourseModuleSection f={f} />
          <CourseMediaSection f={f} />
          <CoursePricingSection f={f} currency={currency} />
          {editing && course?.id && (
            <CourseWhatsAppGroupSection
              courseId={course.id}
              initialUrl={course.whatsappGroupUrl}
              onSaved={onWhatsAppGroupSaved}
            />
          )}
        </div>

        <CoursePreviewAside f={f} currency={currency} />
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
            title: f.title.trim() || "Nouvelle formation",
            category: f.category,
            priceFCFA: Number(f.price),
            mainMediaUrl: f.mainMediaUrl,
            mediaType: f.mediaType,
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
