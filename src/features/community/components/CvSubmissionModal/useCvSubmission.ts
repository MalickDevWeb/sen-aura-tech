import type React from "react";
import { useState } from "react";
import { uploadCv } from "@/services/api/cloudinary";
import { communityApi } from "@/services/api/endpoints/community";
import { cvSubmissionSchema } from "@/services/api/contract/domains/recrutement";
import type { CvPurpose } from "@/domains/contenu";
import { useValidatedForm, validate } from "@/shared/validation";
import { useStableHandler } from "@/shared/hooks/useStableHandler";
import { SPECIALITIES, cvFileSchema, safeFileName } from "./constants";

/** Ce que vise le dépôt : une offre publiée, ou un objet sans offre (vivier, bénévolat, participation). */
export interface CvTarget {
  purpose?: CvPurpose;
  offer?: { id: string; title: string } | null;
}

/** État du formulaire de dépôt de CV, validation, téléversement et envoi. */
export function useCvSubmission(onClose: () => void, target: CvTarget = {}) {
  const offer = target.offer ?? null;
  const [purpose, setPurpose] = useState<CvPurpose>(target.purpose ?? "CANDIDATURE_SPONTANEE");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [speciality, setSpeciality] = useState(SPECIALITIES[0].value);
  const [experienceLevel, setExperienceLevel] = useState("Intermédiaire (2-4 ans)");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [bioSkills, setBioSkills] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const { errors, submit: runValidated, clearError, setServerErrors } = useValidatedForm(cvSubmissionSchema);
  const [fileError, setFileError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  /** Progression de l'envoi du CV (0–100), null hors envoi */
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const handleClose = useStableHandler(onClose);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const fileCheck = cvFile ? validate(cvFileSchema, cvFile) : null;
    setFileError(fileCheck && !fileCheck.ok ? Object.values(fileCheck.errors)[0] : undefined);
    if (fileCheck && !fileCheck.ok) return;

    const values = {
      fullName,
      email,
      phone,
      speciality,
      experienceLevel,
      linkedinUrl,
      bioSkills,
      purpose: offer ? "OFFRE" : purpose,
      offerId: offer?.id,
    };
    await runValidated(values, async (data) => {
      setIsSubmitting(true);
      try {
        let cvUrl: string | undefined;
        if (cvFile) {
          // Envoi direct au stockage (Cloudinary, dossier community_cv), avec ou sans compte.
          setUploadProgress(0);
          const upload = await uploadCv(cvFile, (percent) => setUploadProgress(percent));
          setUploadProgress(null);
          if (!upload.success || !upload.secure_url) {
            setSubmitError(
              `Votre CV n'a pas pu être envoyé (${upload.message || "envoi refusé"}). Réessayez, ou retirez le fichier pour envoyer votre profil sans CV.`,
            );
            return;
          }
          // Mode démo : un petit fichier revient en data URL (gardée dans le navigateur) → seule la référence est transmise.
          cvUrl = /^(https:\/\/|blob:)/.test(upload.secure_url) ? upload.secure_url : undefined;
        }
        const res = await communityApi.submitCv({
          ...data,
          cvUrl,
          cvFileName: cvFile ? safeFileName(cvFile.name) : undefined,
        });
        if (!res.ok) {
          setServerErrors((res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors);
          setSubmitError(
            res.status === 0
              ? "Le serveur ne répond pas. Vérifiez votre connexion puis réessayez."
              : res.error || "Votre profil n'a pas pu être enregistré. Réessayez dans un instant.",
          );
          return;
        }
        setIsSuccess(true);
      } finally {
        setUploadProgress(null);
        setIsSubmitting(false);
      }
    });
  };

  const handleReset = () => {
    setIsSuccess(false);
    setFullName("");
    setEmail("");
    setPhone("");
    setLinkedinUrl("");
    setBioSkills("");
    setCvFile(null);
    setServerErrors(null);
    setFileError(undefined);
    handleClose();
  };
  const onDialogClose = useStableHandler(() => (isSuccess ? handleReset() : handleClose()));

  return {
    offer,
    purpose,
    setPurpose,
    fullName,
    setFullName,
    email,
    setEmail,
    phone,
    setPhone,
    speciality,
    setSpeciality,
    experienceLevel,
    setExperienceLevel,
    linkedinUrl,
    setLinkedinUrl,
    bioSkills,
    setBioSkills,
    cvFile,
    setCvFile,
    errors,
    clearError,
    fileError,
    setFileError,
    isSubmitting,
    submitError,
    uploadProgress,
    isSuccess,
    handleClose,
    handleSubmit,
    handleReset,
    onDialogClose,
  };
}

export type CvSubmissionState = ReturnType<typeof useCvSubmission>;
