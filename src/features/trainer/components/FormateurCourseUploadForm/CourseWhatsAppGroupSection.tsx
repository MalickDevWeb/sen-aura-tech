import React, { useEffect, useState } from "react";
import { FormSection } from "@/shared/components/workspace/SpaceKit";
import { useCan } from "@/shared/shell";
import { Button, Input, Notice } from "@/shared/ui";
import { trainerApi, type TrainerCourseDTO } from "@/services/api/endpoints/trainer";

interface CourseWhatsAppGroupSectionProps {
  courseId: string;
  initialUrl?: string;
  onSaved?: (course: TrainerCourseDTO) => void;
}

export const CourseWhatsAppGroupSection: React.FC<CourseWhatsAppGroupSectionProps> = ({
  courseId,
  initialUrl,
  onSaved,
}) => {
  const canEdit = useCan("academy.groupes_whatsapp", "modifier");
  const [url, setUrl] = useState(initialUrl || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  useEffect(() => setUrl(initialUrl || ""), [initialUrl, courseId]);
  if (!canEdit) return null;

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const result = await trainerApi.updateWhatsAppGroup(courseId, url.trim());
    setSaving(false);
    if (!result.ok || !result.data?.course) {
      setMessage({ tone: "error", text: result.error || "Le lien WhatsApp n'a pas pu être enregistré." });
      return;
    }
    setUrl(result.data.course.whatsappGroupUrl || "");
    setMessage({ tone: "success", text: "Le lien du groupe WhatsApp a été enregistré." });
    onSaved?.(result.data.course);
  };

  return (
    <FormSection
      step={4}
      title="Groupe WhatsApp"
      description="Ajoutez le lien d’invitation HTTPS. Il sera proposé aux apprenants sur la fiche et après leur inscription."
    >
      <div className="space-y-3">
        <Input
          label="Lien d’invitation"
          type="url"
          value={url}
          maxLength={512}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://chat.whatsapp.com/…"
          hint="Laissez vide puis enregistrez pour retirer le lien."
        />
        <div className="flex justify-end">
          <Button type="button" variant="outline" loading={saving} onClick={() => void save()}>
            Enregistrer le lien WhatsApp
          </Button>
        </div>
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
      </div>
    </FormSection>
  );
};
