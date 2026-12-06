/** État et actions du formulaire de réalisation : médias Cloudinary, champs, validation, enregistrement. */
import type React from "react";
import { useEffect, useState } from "react";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { providerApi } from "@/services/api/endpoints/provider";
import { portfolioSchema, type PortfolioItemDTO } from "@/services/api/contract/domains/workspace";
import { useValidatedForm } from "@/shared/validation";
import { proErrorMessage } from "../../hooks/useProDashboard";
import { SPECIALTIES } from "./MediaSlot";

export interface ProPortfolioUploadFormProps {
  onServiceCreated: (service: PortfolioItemDTO) => void;
  onServiceUpdated?: (service: PortfolioItemDTO) => void;
  onCancel?: () => void;
  editItem?: PortfolioItemDTO;
}

export function usePortfolioUploadForm({
  onServiceCreated,
  onServiceUpdated,
  editItem,
}: Omit<ProPortfolioUploadFormProps, "onCancel">) {
  const isEdit = !!editItem;

  const [mainMediaType, setMainMediaType] = useState<"image" | "video">("image");
  const [mainMediaUrl, setMainMediaUrl] = useState("");
  const [mainMediaUploading, setMainMediaUploading] = useState(false);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [galleryUploadingIdx, setGalleryUploadingIdx] = useState<number | null>(null);

  const [title, setTitle] = useState("");
  const [specialty, setSpecialty] = useState(SPECIALTIES[0].name);
  const [location, setLocation] = useState("");
  const [estimatedCostFCFA, setEstimatedCostFCFA] = useState("");
  const [executionTime, setExecutionTime] = useState("");
  const [guaranteePeriod, setGuaranteePeriod] = useState("");
  const [description, setDescription] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const form = useValidatedForm(portfolioSchema);
  const { errors, clearError } = form;

  useEffect(() => {
    if (!editItem) return;
    setTitle(editItem.title || "");
    setSpecialty(editItem.specialty || SPECIALTIES[0].name);
    setLocation(editItem.location || "");
    setEstimatedCostFCFA(editItem.estimatedCostFCFA ? String(editItem.estimatedCostFCFA) : "");
    setExecutionTime(editItem.executionTime || "");
    setGuaranteePeriod(editItem.guaranteePeriod || "");
    setDescription(editItem.description || "");
    setMainMediaUrl(editItem.mainMediaUrl || "");
    setMainMediaType(editItem.mainMediaType || "image");
    setGalleryImages(editItem.galleryImages || []);
  }, [editItem]);

  const handleMainFileUpload = async (file: File) => {
    setMainMediaUploading(true);
    setErrorMsg("");
    const targetType = file.type.startsWith("video/") ? "video" : "image";
    try {
      const result = await uploadToCloudinary(file, "sen_aura_pro_portfolio", targetType);
      if (!result?.secure_url) throw new Error(result?.message);
      setMainMediaType(targetType);
      setMainMediaUrl(result.secure_url);
    } catch (err: any) {
      setErrorMsg(err?.message || "Échec du téléversement du média sur Cloudinary.");
    } finally {
      setMainMediaUploading(false);
    }
  };

  const handleGalleryUpload = async (slotIdx: number, file: File) => {
    setGalleryUploadingIdx(slotIdx);
    setErrorMsg("");
    try {
      const result = await uploadToCloudinary(file, "sen_aura_pro_gallery", "image");
      if (!result?.secure_url) throw new Error(result?.message);
      setGalleryImages((prev) => {
        const next = [...prev];
        next[slotIdx] = result.secure_url;
        return next.filter(Boolean);
      });
    } catch (err: any) {
      setErrorMsg(err?.message || `Échec de l'envoi de la photo ${slotIdx + 1}.`);
    } finally {
      setGalleryUploadingIdx(null);
    }
  };

  /** Validation par portfolioSchema (formulaire ET serveur), puis création (POST) ou modification (PUT). */
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const root = e.currentTarget;
    setErrorMsg("");
    const values = {
      title,
      specialty,
      location,
      estimatedCostFCFA: estimatedCostFCFA.trim(),
      executionTime,
      guaranteePeriod,
      description,
      mainMediaUrl,
      mainMediaType,
      galleryImages: galleryImages.filter(Boolean),
      isActive: isEdit ? editItem?.isActive !== false : true,
    };
    void form.submit(
      values,
      async (input) => {
        setIsSubmitting(true);
        const res =
          isEdit && editItem?.id
            ? await providerApi.updatePortfolioItem(editItem.id, input)
            : await providerApi.createPortfolioItem(input);
        setIsSubmitting(false);
        if (!res.ok || !res.data?.portfolio) {
          form.setServerErrors((res.data as any)?.fieldErrors);
          setErrorMsg(proErrorMessage(res, "La réalisation n'a pas pu être enregistrée."));
          return;
        }
        if (isEdit) onServiceUpdated?.(res.data.portfolio);
        else onServiceCreated(res.data.portfolio);
      },
      root,
    );
  };

  const cost = parseInt(estimatedCostFCFA, 10);

  return {
    isEdit,
    mainMediaType,
    mainMediaUrl,
    setMainMediaUrl,
    mainMediaUploading,
    galleryImages,
    setGalleryImages,
    galleryUploadingIdx,
    title,
    setTitle,
    specialty,
    setSpecialty,
    location,
    setLocation,
    estimatedCostFCFA,
    setEstimatedCostFCFA,
    executionTime,
    setExecutionTime,
    guaranteePeriod,
    setGuaranteePeriod,
    description,
    setDescription,
    isSubmitting,
    errorMsg,
    errors,
    clearError,
    handleMainFileUpload,
    handleGalleryUpload,
    handleSubmit,
    cost,
  };
}

export type PortfolioFormState = ReturnType<typeof usePortfolioUploadForm>;
