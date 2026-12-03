/** Étape 2 : bannière ou vidéo de présentation + 3 supports complémentaires. */
import React from "react";
import { Image as ImageIcon, Video } from "lucide-react";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import { Chips } from "@/shared/ui";
import { FormSection } from "@/shared/components/workspace/SpaceKit";
import type { CourseUploadFormState } from "./useCourseUploadForm";

export const CourseMediaSection: React.FC<{ f: CourseUploadFormState }> = ({ f }) => {
  const { mediaType, attachments } = f;
  return (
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
          onChange={(v) => f.setMediaType(v as "image" | "video")}
        />
      }
    >
      <CloudinaryDropzone
        id="formateur-main-media-dropzone"
        value={f.mainMediaUrl}
        onChange={(url) => {
          f.setMainMediaUrl(url);
          f.clearError("mainMediaUrl");
        }}
        folder="sen_aura_academy_courses"
        acceptedTypes={mediaType}
        maxSizeMB={mediaType === "video" ? 50 : 10}
        label={
          mediaType === "video" ? "Glissez-déposez la vidéo de présentation" : "Glissez-déposez la bannière du cours"
        }
      />
      {f.fieldError("mainMediaUrl") && (
        <p className="mt-2 text-[12.5px] text-danger-500">{f.fieldError("mainMediaUrl")}</p>
      )}
      {f.fieldError("attachmentImages") && (
        <p className="mt-2 text-[12.5px] text-danger-500">{f.fieldError("attachmentImages")}</p>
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
              f.setAttachments(next.filter(Boolean));
            }}
            folder="sen_aura_academy_attachments"
            acceptedTypes="image"
            maxSizeMB={10}
            label={`Support ${i + 1}`}
          />
        ))}
      </div>
    </FormSection>
  );
};
