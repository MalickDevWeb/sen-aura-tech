/** Confirmation d'inscription : référence, étape de paiement partagée si payante, accès à l'espace. */
import React from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/shared/ui";
import { PaymentStep } from "@/shared/components/payment";
import { openExternal } from "@/services/notifications";
import type { AcademyCourse } from "../courseUtils";

export const EnrollSuccess: React.FC<{
  course: AcademyCourse;
  enrollmentId?: string;
  whatsappGroupUrl?: string;
  onGoDashboard: () => void;
}> = ({ course, enrollmentId, whatsappGroupUrl, onGoDashboard }) => (
  <div className="flex flex-col items-center py-4 text-center">
    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold-100 text-gold-700">
      <CheckCircle2 className="h-7 w-7" />
    </span>
    <h2 className="mt-4 text-[20px] font-extrabold text-navy-900">Inscription enregistrée</h2>
    <p className="mt-1 max-w-md text-[14px] text-ink-600">
      Vous êtes inscrit à « {course.title} ».
      {course.priceFCFA > 0
        ? " Finalisez le paiement par Wave ou Orange Money pour activer votre accès."
        : " Formation gratuite : votre accès est ouvert, vous pouvez commencer tout de suite."}
    </p>
    {enrollmentId && <p className="mt-2 text-[12.5px] text-ink-500">Référence : {enrollmentId}</p>}
    {course.priceFCFA > 0 && enrollmentId && (
      <PaymentStep
        purpose="COURSE"
        reference={enrollmentId}
        amountFCFA={course.priceFCFA}
        className="mt-6 w-full max-w-md text-left"
      />
    )}
    {whatsappGroupUrl && (
      <Button variant="outline" className="mt-4" onClick={() => openExternal(whatsappGroupUrl)}>
        Rejoindre le groupe WhatsApp
      </Button>
    )}
    <div className="mt-4 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
      <Button variant={course.priceFCFA > 0 ? "outline" : "primary"} onClick={onGoDashboard}>
        {course.priceFCFA > 0 ? "Aller à mon espace" : "Commencer la formation"}
      </Button>
    </div>
  </div>
);
