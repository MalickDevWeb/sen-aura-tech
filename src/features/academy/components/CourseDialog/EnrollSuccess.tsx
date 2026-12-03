/** Confirmation d'inscription : référence, paiement Wave / Orange Money si payante, accès à l'espace. */
import React from "react";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { Button } from "@/shared/ui";
import type { AcademyCourse } from "../courseUtils";

export const EnrollSuccess: React.FC<{
  course: AcademyCourse;
  enrollmentId?: string;
  onPay: () => void;
  onGoDashboard: () => void;
}> = ({ course, enrollmentId, onPay, onGoDashboard }) => (
  <div className="flex flex-col items-center py-4 text-center">
    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold-100 text-gold-700">
      <CheckCircle2 className="h-7 w-7" />
    </span>
    <h2 className="mt-4 text-[20px] font-extrabold text-navy-900">Inscription enregistrée</h2>
    <p className="mt-1 max-w-md text-[14px] text-ink-600">
      Vous êtes inscrit à « {course.title} ».
      {course.priceFCFA > 0
        ? " Finalisez le paiement par Wave ou Orange Money pour activer votre accès."
        : " Retrouvez la formation dans votre espace."}
    </p>
    {enrollmentId && <p className="mt-2 text-[12.5px] text-ink-500">Référence : {enrollmentId}</p>}
    <div className="mt-6 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
      {course.priceFCFA > 0 && (
        <Button variant="secondary" icon={<MessageCircle className="h-4 w-4" />} onClick={onPay}>
          Payer par Wave / Orange Money
        </Button>
      )}
      <Button variant="primary" onClick={onGoDashboard}>
        Aller à mon espace
      </Button>
    </div>
  </div>
);
