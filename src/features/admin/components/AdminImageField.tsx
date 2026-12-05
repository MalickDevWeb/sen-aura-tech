/**
 * Champ « image » des formulaires admin (AdminFormDialog) : téléversement direct vers Cloudinary, signé par le serveur
 * (aucune adresse à copier-coller). La valeur du champ devient l'adresse https:// renvoyée par Cloudinary.
 */
import React from "react";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";

interface AdminImageFieldProps {
  name: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  value: string;
  /** Dossier Cloudinary autorisé par le serveur (contract/media.ts, MEDIA_FOLDERS). */
  folder: string;
  onChange: (url: string) => void;
}

export const AdminImageField: React.FC<AdminImageFieldProps> = ({
  name,
  label,
  required,
  hint,
  error,
  value,
  folder,
  onChange,
}) => (
  <div className="sm:col-span-2">
    <p className="mb-1.5 text-[14px] font-semibold text-navy-900">
      {label}
      {required && <span className="text-danger-500"> *</span>}
    </p>
    <CloudinaryDropzone
      id={`admin-field-${name}`}
      value={value}
      onChange={(url) => onChange(url)}
      folder={folder}
      acceptedTypes="image"
      maxSizeMB={10}
      label="Glissez-déposez l'image, ou cliquez pour la choisir"
    />
    {error ? (
      <p className="mt-1.5 text-[12.5px] text-danger-500">{error}</p>
    ) : (
      hint && <p className="mt-1.5 text-[12.5px] text-ink-600">{hint}</p>
    )}
  </div>
);
