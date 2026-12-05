import type React from "react";
import { useEffect, useRef, useState } from "react";
import { uploadToCloudinary, type CloudinaryUploadResult } from "@/services/api/cloudinary";
import type { CloudinaryDropzoneProps } from "./types";
import { formatSize, looksPdf, looksVideo } from "./helpers";

type UploadOptions = Required<Pick<CloudinaryDropzoneProps, "folder" | "acceptedTypes" | "maxSizeMB">> &
  Pick<CloudinaryDropzoneProps, "value" | "onChange" | "maxImageSizeMB">;

/** Téléversement : contrôles du fichier, progression réelle, aperçu local, glisser-déposer. */
export function useDropzoneUpload({
  value,
  onChange,
  folder,
  acceptedTypes,
  maxSizeMB,
  maxImageSizeMB,
}: UploadOptions) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [fileInfo, setFileInfo] = useState<{ name: string; size: string; video: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<CloudinaryUploadResult | null>(null);
  const [zoom, setZoom] = useState(false);

  useEffect(
    () => () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    },
    [localPreview],
  );

  const isVideo = meta?.resource_type === "video" || looksVideo(value);
  const isPdf = meta?.format === "pdf" || looksPdf(value);

  const processFile = async (file: File) => {
    setError(null);
    const video = file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name);
    const image = file.type.startsWith("image/");
    const sizeMB = file.size / 1024 / 1024;
    const limit = image && maxImageSizeMB ? Math.min(maxImageSizeMB, maxSizeMB) : maxSizeMB;
    if (sizeMB > limit) {
      setError(`Fichier trop volumineux (${sizeMB.toFixed(1)} Mo) — limite ${limit} Mo.`);
      return;
    }
    const doc = /\.(pdf|docx?|pptx?)$/i.test(file.name);
    if (acceptedTypes === "image" && !image) return setError("Choisissez une image (JPG, PNG ou WEBP).");
    if (acceptedTypes === "video" && !video) return setError("Choisissez une vidéo (MP4, WebM ou MOV).");
    if (acceptedTypes === "document" && !doc) return setError("Choisissez un document (PDF, DOC ou PPT).");
    if (acceptedTypes === "image_or_video" && !image && !video) return setError("Choisissez une photo ou une vidéo.");

    try {
      setLocalPreview(image ? URL.createObjectURL(file) : null);
    } catch {
      setLocalPreview(null);
    }
    setFileInfo({ name: file.name, size: formatSize(file.size), video });
    setUploading(true);
    setProgress(5);
    setStage("Préparation du fichier…");

    const result = await uploadToCloudinary(file, folder, video ? "video" : doc ? "auto" : "image", (p, s) => {
      setProgress(p);
      setStage(s);
    });

    setUploading(false);
    if (result.success && result.secure_url) {
      setMeta(result);
      onChange(result.secure_url, result);
    } else {
      setError(result.message || "Le téléversement a échoué. Vérifiez votre connexion puis réessayez.");
    }
    setLocalPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const clear = () => {
    onChange("", null);
    setMeta(null);
    setFileInfo(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const dropHandlers = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(true);
    },
    onDragLeave: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files?.[0];
      if (f && !uploading) processFile(f);
    },
  };

  const openPicker = () => !uploading && inputRef.current?.click();

  return {
    inputRef,
    dragOver,
    uploading,
    progress,
    stage,
    localPreview,
    fileInfo,
    error,
    meta,
    zoom,
    setZoom,
    isVideo,
    isPdf,
    processFile,
    clear,
    dropHandlers,
    openPicker,
  };
}

export type DropzoneUpload = ReturnType<typeof useDropzoneUpload>;
