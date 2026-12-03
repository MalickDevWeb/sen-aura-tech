import React, { useState } from "react";
import { Send } from "lucide-react";
import { SocialPillsBar } from "@/shared/components/SocialCommunityPills";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { communityApi } from "@/services/api/endpoints/community";
import { cvSubmissionSchema } from "@/services/api/contract/domains/quotes";
import { fileRule, useValidatedForm, validate } from "@/shared/validation";
import { store } from "@/shared/state/store";
import { formatSenegalPhone, sanitizeSenegalPhoneInput } from "@/shared/utils/phoneValidator";
import { Button, Dialog, Input, PhoneInput, Select, Textarea } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { FileField, FormNotice, SuccessPanel } from "@/shared/components/forms/FormBlocks";
import { useStableHandler } from "@/shared/hooks/useStableHandler";

interface CvSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SPECIALITIES = [
  "Développement Web & Mobile",
  "Ingénierie Logicielle & ERP",
  "Énergie Solaire & Électricité",
  "Vidéosurveillance & Sécurité IA",
  "Réseaux, Télécoms & Fibre Optique",
  "Design UI/UX & Graphisme",
  "Marketing Digital & Vente B2B",
  "Autre domaine technique",
].map((v) => ({ value: v, label: v }));

const LEVELS = [
  "Étudiant / Recherche de stage",
  "Junior (0-2 ans)",
  "Intermédiaire (2-4 ans)",
  "Senior (5 ans et +)",
  "Consultant / Freelance",
].map((v) => ({
  value: v,
  label: v,
}));

const MAX_CV_MB = 20;
const cvFileSchema = fileRule(["application/pdf"], MAX_CV_MB, "Le CV");
/** Nom de fichier transmis comme simple libellé (caractères sûrs uniquement). */
const safeFileName = (name: string) =>
  name
    .replace(/[^\p{L}\p{N}._ -]/gu, "_")
    .replace(/-{2,}/g, "-")
    .slice(0, 160) || "cv.pdf";

/**
 * Dépôt de CV dans le vivier de talents : communityApi.submitCv (POST /api/community/cv-submission),
 * fichier PDF téléversé (/api/upload, réservé aux comptes connectés). Validation : cvSubmissionSchema (même schéma que le serveur).
 */
export const CvSubmissionModal: React.FC<CvSubmissionModalProps> = ({ isOpen, onClose }) => {
  const nav = useSiteNav();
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
  const [uploadWarning, setUploadWarning] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const handleClose = useStableHandler(onClose);

  const loggedIn = Boolean(store.isLoggedIn && store.currentUser && store.currentUser.id !== "guest");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setUploadWarning(null);
    const fileCheck = cvFile ? validate(cvFileSchema, cvFile) : null;
    setFileError(fileCheck && !fileCheck.ok ? Object.values(fileCheck.errors)[0] : undefined);
    if (fileCheck && !fileCheck.ok) return;

    const values = { fullName, email, phone, speciality, experienceLevel, linkedinUrl, bioSkills };
    await runValidated(values, async (data) => {
      setIsSubmitting(true);
      try {
        let cvUrl: string | undefined;
        if (cvFile && loggedIn) {
          const upload = await uploadToCloudinary(cvFile, "community_cv", "auto");
          // Mode démo : un petit fichier revient en data URL (gardée dans le navigateur) → seule la référence est transmise.
          if (upload.success && upload.secure_url)
            cvUrl = /^(https:\/\/|blob:)/.test(upload.secure_url) ? upload.secure_url : undefined;
          else
            setUploadWarning(
              `Votre CV n'a pas pu être joint (${upload.message || "téléversement refusé"}). Vous pourrez l'envoyer plus tard.`,
            );
        }
        const res = await communityApi.submitCv({
          ...data,
          cvUrl,
          cvFileName: cvFile && loggedIn ? safeFileName(cvFile.name) : undefined,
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
    setUploadWarning(null);
    handleClose();
  };
  const onDialogClose = useStableHandler(() => (isSuccess ? handleReset() : handleClose()));

  return (
    <Dialog
      open={isOpen}
      onClose={onDialogClose}
      size="lg"
      title={isSuccess ? undefined : "Déposer mon CV"}
      description={
        isSuccess ? undefined : "Rejoignez le vivier de talents SEN AURA TECH : emplois, stages et missions freelance."
      }
      ariaLabel="Profil enregistré"
    >
      {isSuccess ? (
        <div className="space-y-6 pt-2">
          <SuccessPanel title="Profil enregistré">
            Merci {fullName}. Votre profil a rejoint le vivier de compétences SEN AURA TECH ; nous vous contacterons au{" "}
            {formatSenegalPhone(phone)} dès qu'une opportunité correspond.
          </SuccessPanel>
          {uploadWarning && <FormNotice tone="warning">{uploadWarning}</FormNotice>}
          <div className="rounded-2xl border border-ink-100 bg-ink-50 p-4">
            <p className="mb-3 text-[13px] font-semibold text-navy-900">Suivez nos offres sur nos canaux officiels</p>
            <SocialPillsBar />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleReset} data-autofocus>
              Fermer
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <fieldset className="space-y-4">
            <legend className="mb-3 text-[12px] font-bold uppercase tracking-eyebrow text-gold-700">
              Identité & contact
            </legend>
            <Input
              label="Nom complet"
              name="fullName"
              maxLength={80}
              required
              autoComplete="name"
              placeholder="Ex. : Cheikh Tidiane Diop"
              value={fullName}
              error={errors.fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                clearError("fullName");
              }}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <PhoneInput
                label="Téléphone / WhatsApp"
                name="phone"
                required
                value={phone}
                error={errors.phone}
                onChange={(e) => setPhone(formatSenegalPhone(sanitizeSenegalPhoneInput(e.target.value)))}
              />
              <Input
                label="E-mail"
                name="email"
                maxLength={160}
                type="email"
                required
                autoComplete="email"
                placeholder="prenom.nom@email.com"
                value={email}
                error={errors.email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-3 text-[12px] font-bold uppercase tracking-eyebrow text-gold-700">
              Profil & expérience
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Domaine"
                name="speciality"
                error={errors.speciality}
                value={speciality}
                options={SPECIALITIES}
                onChange={(e) => setSpeciality(e.target.value)}
              />
              <Select
                label="Expérience"
                name="experienceLevel"
                error={errors.experienceLevel}
                value={experienceLevel}
                options={LEVELS}
                onChange={(e) => setExperienceLevel(e.target.value)}
              />
            </div>
            <Input
              label="Profil LinkedIn"
              name="linkedinUrl"
              type="url"
              hint="Facultatif"
              placeholder="https://linkedin.com/in/…"
              value={linkedinUrl}
              error={errors.linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
            />
            <Textarea
              label="Compétences & disponibilité"
              name="bioSkills"
              maxLength={2000}
              error={errors.bioSkills}
              rows={3}
              placeholder="Ex. : React, Node.js, dimensionnement solaire — disponible immédiatement"
              value={bioSkills}
              onChange={(e) => setBioSkills(e.target.value)}
            />
            <FileField
              label="CV (PDF)"
              accept="application/pdf,.pdf"
              file={cvFile}
              onChange={(f) => {
                setCvFile(f);
                setFileError(undefined);
              }}
              error={fileError}
              disabled={!loggedIn}
              placeholder="Joindre mon CV (PDF, 20 Mo max.)"
              hint={
                loggedIn ? (
                  "Facultatif"
                ) : (
                  <>
                    Le dépôt de fichier nécessite un compte.{" "}
                    <button
                      type="button"
                      className="font-semibold text-navy-900 underline underline-offset-2"
                      onClick={() => {
                        handleClose();
                        nav.openAuth();
                      }}
                    >
                      Se connecter
                    </button>{" "}
                    (votre saisie est conservée) ou envoyez votre profil sans pièce jointe.
                  </>
                )
              }
            />
          </fieldset>

          {submitError && <FormNotice tone="error">{submitError}</FormNotice>}

          <div className="flex flex-col gap-3 border-t border-ink-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12.5px] text-ink-500">Vos données servent uniquement au recrutement SEN AURA TECH.</p>
            <Button type="submit" variant="secondary" loading={isSubmitting} icon={<Send className="h-4 w-4" />}>
              {isSubmitting ? "Envoi en cours…" : "Envoyer mon profil"}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
};
