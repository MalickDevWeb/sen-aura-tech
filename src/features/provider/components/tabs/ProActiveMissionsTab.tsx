import React, { useCallback, useState } from "react";
import { Wrench, Phone, MessageCircle, ArrowRight, CheckCircle2, ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { getWhatsAppLink } from "@/services/notifications/whatsappHelper";
import {
  Button,
  Dialog,
  EmptyState,
  PriceDisplay,
  Textarea,
  buttonClass,
  CellText,
  DataTable,
  Notice,
  type DataTableColumn,
} from "@/shared/ui";
import type { Mission } from "../../hooks/useProDashboard";
import { MissionStatusBadge, NEXT_STEP } from "../MissionStatusBadge";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate } from "@/shared/utils/format";
import { proMissionStatusSchema } from "@/services/api/contract/domains/workspace";
import { useValidatedForm, type FieldErrors } from "@/shared/validation";

interface ProActiveMissionsTabProps {
  activeMissions: Mission[];
  loading: boolean;
  actionLoading: string | null;
  onGoAvailable: () => void;
  onUpdateStep: (id: string, status: "EN_ROUTE" | "SUR_SITE" | "TRAVAUX_EN_COURS") => void;
  onFinalize: (
    mission: Mission,
    input: { technicianReport?: string; completionPhoto?: string },
  ) => Promise<{ ok: true } | { ok: false; error: string; fieldErrors?: FieldErrors }>;
}

export const ProActiveMissionsTab: React.FC<ProActiveMissionsTabProps> = ({
  activeMissions,
  loading,
  actionLoading,
  onGoAvailable,
  onUpdateStep,
  onFinalize,
}) => {
  const [closing, setClosing] = useState<Mission | null>(null);
  const [report, setReport] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [finalizeError, setFinalizeError] = useState("");
  const form = useValidatedForm(proMissionStatusSchema);
  const { setServerErrors } = form;

  const closeDialog = useCallback(() => {
    setClosing(null);
    setReport("");
    setPhotoUrl("");
    setUploadError("");
    setFinalizeError("");
    setServerErrors(null);
  }, [setServerErrors]);

  /** Clôture validée par proMissionStatusSchema (même schéma que le serveur). */
  const finalize = async (mission: Mission) => {
    setFinalizeError("");
    await form.submit({ status: "TERMINEE", technicianReport: report, completionPhoto: photoUrl }, async (input) => {
      const res = await onFinalize(mission, {
        technicianReport: input.technicianReport || undefined,
        completionPhoto: input.completionPhoto,
      });
      if (res.ok === true) closeDialog();
      else {
        setServerErrors(res.fieldErrors);
        setFinalizeError(res.error);
      }
    });
  };

  const uploadPhoto = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setUploadError("");
    try {
      const res = await uploadToCloudinary(file, "sen_aura_pro_missions", "image");
      if (!res?.secure_url) throw new Error();
      setPhotoUrl(res.secure_url);
    } catch (e: any) {
      setUploadError(e?.message || "La photo n'a pas pu être envoyée.");
    } finally {
      setUploading(false);
    }
  };

  const columns: DataTableColumn<Mission>[] = [
    {
      key: "mission",
      header: "Intervention",
      primary: true,
      render: (m) => (
        <CellText
          icon={<Wrench className="h-4 w-4" />}
          title={m.title}
          sub={[m.id, m.pole].filter(Boolean).join(" · ")}
        />
      ),
    },
    { key: "client", header: "Client", render: (m) => m.clientName || "—" },
    { key: "place", header: "Lieu", render: (m) => m.location || "—" },
    { key: "date", header: "Date prévue", render: (m) => formatDate(m.scheduledDate) || "À planifier" },
    { key: "reward", header: "Montant", render: (m) => <PriceDisplay amountFcfa={m.rewardFCFA} /> },
    { key: "status", header: "Statut", aside: true, render: (m) => <MissionStatusBadge status={m.status} /> },
  ];

  return (
    <div className="space-y-5">
      <TabHeader
        title="Interventions en cours"
        count={activeMissions.length}
        subtitle="Mettez à jour l'avancement à chaque étape : le client est informé en temps réel."
      />

      <DataTable
        label="Mes interventions en cours"
        rows={activeMissions}
        rowKey={(m) => m.id}
        columns={columns}
        loading={loading}
        actions={(m) => {
          const next = NEXT_STEP[m.status];
          const phone = (m.clientPhone || "").replace(/\s+/g, "");
          return (
            <>
              {next ? (
                <Button
                  size="sm"
                  iconRight={<ArrowRight className="h-4 w-4" />}
                  loading={actionLoading === m.id}
                  onClick={() => onUpdateStep(m.id, next.status)}
                >
                  {next.label}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  onClick={() => setClosing(m)}
                >
                  Clôturer
                </Button>
              )}
              {phone && (
                <>
                  <a
                    href={`tel:${phone}`}
                    className={buttonClass("outline", "icon", "h-9 w-9")}
                    aria-label={`Appeler ${m.clientName || "le client"}`}
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                  <a
                    href={getWhatsAppLink(
                      phone,
                      `Bonjour ${m.clientName || ""}, je suis le technicien SEN AURA TECH en charge de votre intervention « ${m.title} ».`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClass("outline", "icon", "h-9 w-9")}
                    aria-label={`Écrire à ${m.clientName || "le client"} sur WhatsApp`}
                  >
                    <MessageCircle className="h-4 w-4" />
                  </a>
                </>
              )}
            </>
          );
        }}
        empty={
          <EmptyState
            icon={<Wrench className="h-5 w-5" />}
            title="Aucune intervention en cours"
            text="Acceptez une demande disponible pour la retrouver ici et suivre son avancement."
            action={
              <Button size="sm" onClick={onGoAvailable}>
                Voir les demandes disponibles
              </Button>
            }
          />
        }
      />

      <Dialog
        open={!!closing}
        onClose={closeDialog}
        title="Clôturer l'intervention"
        description={closing ? `${closing.title} — ${closing.clientName || ""}` : undefined}
        footer={
          closing && (
            <>
              <Button variant="ghost" onClick={closeDialog}>
                Annuler
              </Button>
              <Button
                variant="secondary"
                icon={<CheckCircle2 className="h-4 w-4" />}
                loading={actionLoading === closing.id}
                disabled={uploading}
                onClick={() => void finalize(closing)}
              >
                Valider la fin des travaux
              </Button>
            </>
          )
        }
      >
        {closing && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-ink-50 px-4 py-3 text-[14px]">
              <span className="text-ink-600">Montant de l'intervention</span>
              <PriceDisplay amountFcfa={closing.rewardFCFA} />
            </div>
            {finalizeError && <Notice tone="error">{finalizeError}</Notice>}
            <Textarea
              label="Rapport de fin de travaux"
              name="technicianReport"
              rows={4}
              value={report}
              error={form.errors.technicianReport}
              onChange={(e) => {
                setReport(e.target.value);
                form.clearError("technicianReport");
              }}
              maxLength={3000}
              placeholder="Travaux réalisés, tests effectués, observations pour le client…"
            />
            <div>
              <p className="mb-1 text-[13px] font-semibold text-navy-900">Photo de fin de chantier (facultatif)</p>
              {photoUrl ? (
                <div className="relative inline-block">
                  <Image
                    src={photoUrl}
                    alt="Photo de fin de chantier"
                    width={160}
                    height={120}
                    unoptimized
                    className="h-[120px] w-[160px] rounded-xl object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoUrl("")}
                    aria-label="Retirer la photo"
                    className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-ink-600 shadow-card hover:text-danger-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label
                  className={buttonClass(
                    "outline",
                    "sm",
                    `cursor-pointer ${uploading ? "pointer-events-none opacity-60" : ""}`,
                  )}
                >
                  <ImagePlus className="h-4 w-4" />
                  {uploading ? "Envoi en cours…" : "Ajouter une photo"}
                  <input
                    type="file"
                    name="completionPhoto"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => uploadPhoto(e.target.files?.[0])}
                    disabled={uploading}
                  />
                </label>
              )}
              {(uploadError || form.errors.completionPhoto) && (
                <Notice tone="error" className="mt-2">
                  {uploadError || form.errors.completionPhoto}
                </Notice>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
