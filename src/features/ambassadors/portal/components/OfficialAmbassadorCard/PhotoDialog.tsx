import React from "react";
import { Crop, Trash2, Upload } from "lucide-react";
import { PhotoCropper } from "@/shared/components/PhotoCropper";
import { Button, Dialog } from "@/shared/ui";
import type { OfficialCardState } from "./useOfficialCard";

/** Fenêtre de gestion de la photo : import, recadrage, retrait. */
export const PhotoDialog: React.FC<{ card: OfficialCardState }> = ({ card }) => {
  const { photoOpen, setPhotoOpen, cropSrc, setCropSrc, fileInputRef, handleFileUpload, photoUrl, setPhoto, announce } =
    card;
  return (
    <Dialog
      open={photoOpen}
      onClose={() => {
        setPhotoOpen(false);
        setCropSrc(null);
      }}
      size="sm"
      title={cropSrc ? "Cadrer la photo" : "Photo de la carte"}
      description={
        cropSrc
          ? "Déplacez et agrandissez la photo pour obtenir le meilleur cadrage."
          : "Une photo de face, nette et sur fond clair. JPG, PNG ou WebP, 5 Mo maximum."
      }
    >
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
      {cropSrc ? (
        <PhotoCropper
          src={cropSrc}
          onCancel={() => setCropSrc(null)}
          onConfirm={(url) => {
            setPhoto(url);
            setCropSrc(null);
            setPhotoOpen(false);
            announce("Photo mise à jour.");
          }}
        />
      ) : (
        <div className="space-y-2">
          <Button fullWidth onClick={() => fileInputRef.current?.click()} icon={<Upload className="h-4 w-4" />}>
            {photoUrl ? "Importer une autre photo" : "Importer une photo"}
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
              onClick={() => {
                setPhoto(undefined);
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
