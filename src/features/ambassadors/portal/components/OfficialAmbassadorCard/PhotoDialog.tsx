import React from "react";
import { Crop, Loader2, Trash2, Upload } from "lucide-react";
import { PhotoCropper } from "@/shared/components/PhotoCropper";
import { Button, Dialog, Notice } from "@/shared/ui";
import type { OfficialCardState } from "./useOfficialCard";

/** Fenêtre de gestion de la photo : import, recadrage, retrait ; la photo est enregistrée sur la fiche. */
export const PhotoDialog: React.FC<{ card: OfficialCardState }> = ({ card }) => {
  const { photoOpen, setPhotoOpen, cropSrc, setCropSrc, fileInputRef, handleFileUpload, photoUrl, setPhoto, announce } =
    card;
  const { photoSaving, photoError } = card;
  const close = () => {
    if (photoSaving) return;
    setPhotoOpen(false);
    setCropSrc(null);
  };
  return (
    <Dialog
      open={photoOpen}
      onClose={close}
      size="sm"
      title={cropSrc ? "Cadrer la photo" : "Photo de la carte"}
      description={
        cropSrc
          ? "Déplacez et agrandissez la photo pour obtenir le meilleur cadrage."
          : "Une photo de face, nette et sur fond clair. JPG, PNG ou WebP, 25 Mo maximum. Elle s'affiche au recto de votre carte."
      }
    >
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
      {photoError && <Notice tone="error">{photoError}</Notice>}
      {photoSaving ? (
        <p
          className="flex items-center justify-center gap-2 py-6 text-[14px] font-semibold text-navy-900"
          role="status"
        >
          <Loader2 className="h-5 w-5 animate-spin text-gold-600" aria-hidden="true" />
          Enregistrement de la photo…
        </p>
      ) : cropSrc ? (
        <PhotoCropper
          src={cropSrc}
          onCancel={() => setCropSrc(null)}
          onConfirm={async (url) => {
            setCropSrc(null);
            if (!(await setPhoto(url))) return;
            setPhotoOpen(false);
            announce("Photo enregistrée : elle s'affiche au recto de votre carte.");
          }}
        />
      ) : (
        <div className="space-y-2">
          <Button fullWidth onClick={() => fileInputRef.current?.click()} icon={<Upload className="h-4 w-4" />}>
            {photoUrl ? "Importer une autre photo" : "Importer ma photo"}
          </Button>
          {photoUrl && (
            <Button
              fullWidth
              variant="outline"
              onClick={() => setCropSrc(photoUrl)}
              icon={<Crop className="h-4 w-4" />}
            >
              Recadrer la photo
            </Button>
          )}
          {photoUrl && (
            <Button
              fullWidth
              variant="ghost"
              onClick={async () => {
                if (!(await setPhoto(undefined))) return;
                setPhotoOpen(false);
                announce("Photo retirée : vos initiales s'affichent sur la carte.");
              }}
              icon={<Trash2 className="h-4 w-4" />}
            >
              Retirer la photo
            </Button>
          )}
        </div>
      )}
    </Dialog>
  );
};
