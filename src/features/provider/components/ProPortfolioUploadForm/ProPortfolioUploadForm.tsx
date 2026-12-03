/** Formulaire de publication d une réalisation du prestataire. */
import React from "react";
import { ArrowLeft } from "lucide-react";
import { Button, Card, Notice } from "@/shared/ui";
import { MediaSlot } from "./MediaSlot";
import { SpecialtyPicker } from "./SpecialtyPicker";
import { PortfolioDetailsCard } from "./PortfolioDetailsCard";
import { PortfolioPreview } from "./PortfolioPreview";
import { usePortfolioUploadForm, type ProPortfolioUploadFormProps } from "./usePortfolioUploadForm";

export const ProPortfolioUploadForm: React.FC<ProPortfolioUploadFormProps> = ({
  onServiceCreated,
  onServiceUpdated,
  onCancel,
  editItem,
}) => {
  const f = usePortfolioUploadForm({ onServiceCreated, onServiceUpdated, editItem });
  const {
    isEdit,
    mainMediaType,
    mainMediaUrl,
    setMainMediaUrl,
    mainMediaUploading,
    galleryImages,
    setGalleryImages,
    galleryUploadingIdx,
    specialty,
    setSpecialty,
    isSubmitting,
    errorMsg,
    errors,
    clearError,
    handleMainFileUpload,
    handleGalleryUpload,
    handleSubmit,
  } = f;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[22px] font-extrabold leading-tight text-navy-900 sm:text-[26px]">
            {isEdit ? "Modifier la réalisation" : "Publier une réalisation"}
          </h2>
          <p className="mt-1 text-[14px] text-ink-600">
            1 photo ou vidéo principale et jusqu'à 3 photos de chantier pour présenter votre travail.
          </p>
        </div>
        {onCancel && (
          <Button variant="ghost" size="sm" icon={<ArrowLeft className="h-4 w-4" />} onClick={onCancel}>
            Retour au portfolio
          </Button>
        )}
      </div>

      {errorMsg && <Notice tone="error">{errorMsg}</Notice>}

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 items-start gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <SpecialtyPicker specialty={specialty} setSpecialty={setSpecialty} />

          <Card as="section" padding="lg">
            <h3 className="text-[16px] font-bold text-navy-900">
              Photos et vidéo <span className="text-danger-500">*</span>
            </h3>
            <p className="mt-1 text-[13px] text-ink-600">
              Média principal : photo (JPG, PNG, WEBP — 10 Mo max) ou vidéo avant/après (MP4, WebM — 50 Mo max).
            </p>
            <div className="mt-3">
              <MediaSlot
                large
                name="mainMediaUrl"
                url={mainMediaUrl}
                type={mainMediaType}
                uploading={mainMediaUploading}
                label="Ajouter la photo ou la vidéo principale"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                onFile={(f) => {
                  clearError("mainMediaUrl");
                  void handleMainFileUpload(f);
                }}
                onClear={() => setMainMediaUrl("")}
              />
              {errors.mainMediaUrl && (
                <p className="mt-1.5 text-[12.5px] font-medium text-danger-500" role="alert">
                  {errors.mainMediaUrl}
                </p>
              )}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <MediaSlot
                  key={i}
                  url={galleryImages[i] || ""}
                  type="image"
                  uploading={galleryUploadingIdx === i}
                  label={`Photo ${i + 1}`}
                  accept="image/*"
                  onFile={(f) => handleGalleryUpload(i, f)}
                  onClear={() => setGalleryImages((prev) => prev.filter((_, idx) => idx !== i))}
                />
              ))}
            </div>
            {Object.entries(errors).find(([k, v]) => k.startsWith("galleryImages") && v)?.[1] && (
              <p className="mt-1.5 text-[12.5px] font-medium text-danger-500" role="alert">
                {Object.entries(errors).find(([k, v]) => k.startsWith("galleryImages") && v)?.[1]}
              </p>
            )}
          </Card>

          <PortfolioDetailsCard f={f} />

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            {onCancel && (
              <Button variant="ghost" onClick={onCancel}>
                Annuler
              </Button>
            )}
            <Button
              type="submit"
              variant="secondary"
              loading={isSubmitting}
              disabled={mainMediaUploading || galleryUploadingIdx !== null}
            >
              {isEdit ? "Enregistrer les modifications" : "Publier sur mon profil"}
            </Button>
          </div>
        </div>

        {/* Aperçu de la carte telle qu'affichée dans le portfolio */}
        <PortfolioPreview f={f} />
      </form>
    </div>
  );
};

export default ProPortfolioUploadForm;
