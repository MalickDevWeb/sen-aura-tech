import React from "react";
import type { ProfileType } from "@/services/api/contracts";
import { ActionConfirmModal } from "@/shared/components/ActionConfirmModal";
import { CustomDialog } from "@/shared/components/CustomDialog";
import { OfficialCertificateModal } from "@/features/documents";
import { VendorProductMediaModal } from "@/features/seller";
import { CoursePreviewModal } from "@/features/trainer";
import { ActivateProfileModal } from "../../components/ActivateProfileModal";
import type { DashboardPageState } from "./useDashboardPageState";

interface DashboardModalsProps {
  s: DashboardPageState;
  currency: "FCFA" | "EUR";
  isActivationModalOpen: boolean;
  setIsActivationModalOpen: (open: boolean) => void;
  activationInitialProfile?: ProfileType;
}

/** Fenêtres de la page : confirmation, saisie, certificat, aperçu de cours, médias produit, activation. */
export const DashboardModals: React.FC<DashboardModalsProps> = ({
  s,
  currency,
  isActivationModalOpen,
  setIsActivationModalOpen,
  activationInitialProfile,
}) => {
  const { confirmConfig, setConfirmConfig, promptConfig, setPromptConfig } = s;
  const { selectedCertStudent, setSelectedCertStudent, selectedCoursePreview, setSelectedCoursePreview } = s;
  const { selectedVendorProductForMedia, setSelectedVendorProductForMedia } = s;
  return (
    <>
      <ActionConfirmModal config={confirmConfig} onClose={() => setConfirmConfig(null)} />

      <CustomDialog
        isOpen={!!promptConfig}
        type="prompt"
        title={promptConfig?.title || ""}
        message={promptConfig?.message || ""}
        placeholder={promptConfig?.placeholder}
        defaultValue={promptConfig?.defaultValue}
        confirmLabel="Valider"
        cancelLabel="Annuler"
        onConfirm={(val) => {
          promptConfig?.resolve(val);
          setPromptConfig(null);
        }}
        onCancel={() => {
          promptConfig?.resolve(undefined);
          setPromptConfig(null);
        }}
      />

      <OfficialCertificateModal
        isOpen={!!selectedCertStudent}
        onClose={() => setSelectedCertStudent(null)}
        certificate={
          selectedCertStudent
            ? {
                // Aperçu : aucun certificat n'est délivré tant qu'il n'existe pas d'API de délivrance
                id: "APERÇU",
                preview: true,
                studentName: selectedCertStudent.name,
                courseTitle: selectedCertStudent.course,
                issueDate: selectedCertStudent.date || undefined,
                scoreOrMention: selectedCertStudent.mention || undefined,
                category: selectedCertStudent.category,
                instructorName: selectedCertStudent.instructor || selectedCertStudent.instructorName || undefined,
                hoursCount: Number(selectedCertStudent.hours) || 0,
              }
            : null
        }
      />

      <CoursePreviewModal
        course={selectedCoursePreview}
        onClose={() => setSelectedCoursePreview(null)}
        currency={currency}
      />

      {selectedVendorProductForMedia && (
        <VendorProductMediaModal
          product={selectedVendorProductForMedia}
          onClose={() => setSelectedVendorProductForMedia(null)}
          currency={currency}
        />
      )}

      {isActivationModalOpen && (
        <ActivateProfileModal
          isOpen
          onClose={() => setIsActivationModalOpen(false)}
          initialProfile={activationInitialProfile}
        />
      )}
    </>
  );
};
