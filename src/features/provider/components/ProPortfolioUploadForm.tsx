/**
 * Publication / modification d'une réalisation du portfolio Pro :
 * 1 média principal (photo ou vidéo) + 3 photos de chantier, téléversés sur Cloudinary,
 * puis POST /api/pro/portfolio (création) ou PUT /api/pro/portfolio/:id (modification).
 */
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ImagePlus, Video, Loader2, X, Sun, Zap, Shield, Server, Snowflake, Cpu, Check } from "lucide-react";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { providerApi } from "@/services/api/endpoints/provider";
import { portfolioSchema, type PortfolioItemDTO } from "@/services/api/contract/domains/workspace";
import { useValidatedForm } from "@/shared/validation";
import { proErrorMessage } from "../hooks/useProDashboard";
import { Button, Card, Input, PriceDisplay, Textarea, Badge, Notice } from "@/shared/ui";

interface ProPortfolioUploadFormProps {
  onServiceCreated: (service: PortfolioItemDTO) => void;
  onServiceUpdated?: (service: PortfolioItemDTO) => void;
  onCancel?: () => void;
  editItem?: PortfolioItemDTO;
}

const SPECIALTIES = [
  { name: "Installation Solaire & Onduleurs", icon: Sun },
  { name: "Pompage Solaire & Forages", icon: Zap },
  { name: "Vidéosurveillance & Alarmes", icon: Shield },
  { name: "Câblage Réseaux & Fibre Optique", icon: Server },
  { name: "Climatisation & Froid Industriel", icon: Snowflake },
  { name: "Domotique & Électricité Bâtiment", icon: Cpu },
];

/** Emplacement de téléversement (média principal ou photo de galerie). */
const MediaSlot: React.FC<{
  url: string;
  type: "image" | "video";
  uploading: boolean;
  label: string;
  accept: string;
  large?: boolean;
  /** Nom du champ (focus sur le premier champ en erreur). */
  name?: string;
  onFile: (file: File) => void;
  onClear: () => void;
}> = ({ url, type, uploading, label, accept, large, name, onFile, onClear }) => (
  <div className={`relative overflow-hidden rounded-2xl border border-dashed border-ink-200 bg-ink-50 ${large ? "aspect-video" : "aspect-square"}`}>
    {url ? (
      <>
        {type === "video" ? (
          <video src={url} controls playsInline className="h-full w-full object-cover" />
        ) : (
          <Image src={url} alt={label} fill unoptimized sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
        )}
        <button type="button" onClick={onClear} aria-label={`Retirer : ${label}`} className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-ink-600 shadow-card hover:text-danger-500">
          <X className="h-4 w-4" />
        </button>
      </>
    ) : (
      <label className={`flex h-full cursor-pointer flex-col items-center justify-center gap-1.5 p-3 text-center text-ink-600 hover:bg-ink-100 ${uploading ? "pointer-events-none" : ""}`}>
        {uploading ? <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-hidden="true" /> : type === "video" ? <Video className="h-6 w-6" aria-hidden="true" /> : <ImagePlus className="h-6 w-6" aria-hidden="true" />}
        <span className="text-[12.5px] font-semibold text-navy-900">{uploading ? "Envoi en cours…" : label}</span>
        <input
          type="file"
          name={name}
          accept={accept}
          className="sr-only"
          disabled={uploading}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            e.target.value = "";
          }}
        />
      </label>
    )}
  </div>
);

export const ProPortfolioUploadForm: React.FC<ProPortfolioUploadFormProps> = ({ onServiceCreated, onServiceUpdated, onCancel, editItem }) => {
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
      if (!result?.secure_url) throw new Error();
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
      if (!result?.secure_url) throw new Error();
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
        const res = isEdit && editItem?.id ? await providerApi.updatePortfolioItem(editItem.id, input) : await providerApi.createPortfolioItem(input);
        setIsSubmitting(false);
        if (!res.ok || !res.data?.portfolio) {
          form.setServerErrors((res.data as any)?.fieldErrors);
          setErrorMsg(proErrorMessage(res, "La réalisation n'a pas pu être enregistrée."));
          return;
        }
        if (isEdit) onServiceUpdated?.(res.data.portfolio);
        else onServiceCreated(res.data.portfolio);
      },
      root
    );
  };

  const cost = parseInt(estimatedCostFCFA, 10);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[22px] font-extrabold leading-tight text-navy-900 sm:text-[26px]">{isEdit ? "Modifier la réalisation" : "Publier une réalisation"}</h2>
          <p className="mt-1 text-[14px] text-ink-600">1 photo ou vidéo principale et jusqu'à 3 photos de chantier pour présenter votre travail.</p>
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
          <Card as="section" padding="lg">
            <h3 className="text-[16px] font-bold text-navy-900">Spécialité</h3>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SPECIALTIES.map(({ name, icon: Icon }) => {
                const active = specialty === name;
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSpecialty(name)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13.5px] font-semibold transition-colors ${
                      active ? "border-navy-900 bg-navy-50 text-navy-900" : "border-ink-200 text-ink-700 hover:bg-ink-50"
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? "text-gold-600" : "text-ink-500"}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1">{name}</span>
                    {active && <Check className="h-4 w-4 shrink-0 text-navy-900" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card as="section" padding="lg">
            <h3 className="text-[16px] font-bold text-navy-900">
              Photos et vidéo <span className="text-danger-500">*</span>
            </h3>
            <p className="mt-1 text-[13px] text-ink-600">Média principal : photo (JPG, PNG, WEBP — 10 Mo max) ou vidéo avant/après (MP4, WebM — 50 Mo max).</p>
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

          <Card as="section" padding="lg" className="space-y-4">
            <h3 className="text-[16px] font-bold text-navy-900">Détails de la prestation</h3>
            <Input
              label="Intitulé"
              name="title"
              required
              value={title}
              error={errors.title}
              onChange={(e) => {
                setTitle(e.target.value);
                clearError("title");
              }}
              maxLength={120}
              placeholder="Ex : Installation kit solaire 5 kVA hybride"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Zone d'intervention"
                name="location"
                required
                value={location}
                error={errors.location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  clearError("location");
                }}
                maxLength={120}
                placeholder="Ex : Dakar, Thiès"
              />
              <Input
                label="Tarif indicatif (FCFA)"
                name="estimatedCostFCFA"
                type="number"
                inputMode="numeric"
                min={0}
                step={1000}
                value={estimatedCostFCFA}
                error={errors.estimatedCostFCFA}
                onChange={(e) => {
                  setEstimatedCostFCFA(e.target.value);
                  clearError("estimatedCostFCFA");
                }}
                hint="Laisser vide pour « Sur devis »"
              />
              <Input
                label="Durée d'exécution"
                name="executionTime"
                value={executionTime}
                error={errors.executionTime}
                onChange={(e) => {
                  setExecutionTime(e.target.value);
                  clearError("executionTime");
                }}
                maxLength={60}
                placeholder="Ex : 2 jours"
              />
              <Input
                label="Garantie"
                name="guaranteePeriod"
                value={guaranteePeriod}
                error={errors.guaranteePeriod}
                onChange={(e) => {
                  setGuaranteePeriod(e.target.value);
                  clearError("guaranteePeriod");
                }}
                maxLength={60}
                placeholder="Ex : 12 mois main d'œuvre"
              />
            </div>
            <Textarea
              label="Description des travaux"
              name="description"
              rows={4}
              value={description}
              error={errors.description}
              onChange={(e) => {
                setDescription(e.target.value);
                clearError("description");
              }}
              maxLength={2000}
              placeholder="Étapes du chantier, matériels installés, résultat pour le client…"
            />
          </Card>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            {onCancel && (
              <Button variant="ghost" onClick={onCancel}>
                Annuler
              </Button>
            )}
            <Button type="submit" variant="secondary" loading={isSubmitting} disabled={mainMediaUploading || galleryUploadingIdx !== null}>
              {isEdit ? "Enregistrer les modifications" : "Publier sur mon profil"}
            </Button>
          </div>
        </div>

        {/* Aperçu de la carte telle qu'affichée dans le portfolio */}
        <aside className="lg:sticky lg:top-24 lg:col-span-2">
          <p className="mb-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-ink-500">Aperçu</p>
          <Card padding="none" className="overflow-hidden">
            <div className="relative aspect-[4/3] bg-ink-100">
              {mainMediaUrl ? (
                mainMediaType === "video" ? (
                  <video src={mainMediaUrl} controls playsInline className="h-full w-full object-cover" />
                ) : (
                  <Image src={mainMediaUrl} alt="" fill unoptimized sizes="400px" className="object-cover" />
                )
              ) : (
                <span className="flex h-full items-center justify-center text-ink-400">
                  <ImagePlus className="h-8 w-8" aria-hidden="true" />
                </span>
              )}
              <Badge tone="navy" className="absolute left-3 top-3">
                {specialty}
              </Badge>
            </div>
            <div className="p-4">
              <h4 className="text-[15px] font-bold text-navy-900">{title || "Intitulé de la réalisation"}</h4>
              <p className="mt-1 line-clamp-3 text-[13px] text-ink-600">{description || "Description des travaux réalisés."}</p>
              <div className="mt-3 flex items-center justify-between text-[13px] text-ink-600">
                <span>{location || "Zone d'intervention"}</span>
                <PriceDisplay amountFcfa={Number.isFinite(cost) && cost > 0 ? cost : null} />
              </div>
            </div>
          </Card>
        </aside>
      </form>
    </div>
  );
};

export default ProPortfolioUploadForm;
