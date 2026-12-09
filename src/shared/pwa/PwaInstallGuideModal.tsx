"use client";

import React from "react";
import { MoreVertical, PlusSquare, Share, Smartphone } from "lucide-react";
import { Dialog } from "@/shared/overlays/Dialog";
import { usePwa } from "./PwaContext";

/** Guide d'installation manuel pour iOS / iPadOS (Safari) et navigateurs sans invite native. */
export const PwaInstallGuideModal: React.FC = () => {
  const { isGuideOpen, closeGuide, env } = usePwa();
  const isIos = env.platform === "ios" || env.platform === "ipados";
  const isIosNonSafari = isIos && env.browser !== "safari";

  return (
    <Dialog
      open={isGuideOpen}
      onClose={closeGuide}
      size="sm"
      title="Installer SEN AURA TECH"
      description="Ajoutez l'application à votre écran d'accueil pour un accès rapide."
      footer={
        <button
          type="button"
          onClick={closeGuide}
          className="inline-flex h-10 w-full items-center justify-center rounded-full bg-navy-900 px-5 text-[14px] font-semibold text-on-strong transition-colors hover:bg-navy-800"
        >
          Compris
        </button>
      }
    >
      <div className="space-y-4">
        {isIosNonSafari && (
          <div className="rounded-xl border border-gold-400 bg-gold-100 p-3 text-[13px] text-navy-950">
            Sur iPhone et iPad, l&apos;installation passe par <strong>Safari</strong>. Ouvrez ce lien dans Safari pour
            l&apos;ajouter à votre écran d&apos;accueil.
          </div>
        )}

        {isIos ? (
          <ol className="space-y-3 text-[14px] text-fg">
            <li className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-900">
                <Share className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                Appuyez sur le bouton <strong>Partager</strong> dans la barre de Safari.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-900">
                <PlusSquare className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                Faites défiler vers le bas puis touchez <strong>« Sur l&apos;écran d&apos;accueil »</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-100 text-navy-900">
                <Smartphone className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                Confirmez avec <strong>« Ajouter »</strong> en haut à droite.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="space-y-3 text-[14px] text-fg">
            <li className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-900">
                <MoreVertical className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                Ouvrez le menu de votre navigateur (icône en haut à droite).
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-100 text-navy-900">
                <Smartphone className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                Sélectionnez <strong>« Installer l&apos;application »</strong> ou{" "}
                <strong>« Ajouter à l&apos;écran d&apos;accueil »</strong>.
              </span>
            </li>
          </ol>
        )}
      </div>
    </Dialog>
  );
};
