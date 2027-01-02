import React, { useEffect, useState } from "react";
import { ShoppingCart } from "lucide-react";
import { Badge, Button, Dialog, Notice, PriceDisplay } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { cartActions, getSession, sessionActions } from "@/shared/shell";
import { academyApi } from "@/services/api/endpoints/academy";
import { academyCohortesApi, type DisponibiliteFormationDto } from "@/services/api/endpoints/academyCohortes";
import { AcademyCourse } from "../courseUtils";
import { useSystemConfig } from "@/config/system-config";
import { courseWhatsAppGroupUrlFor, httpsWhatsAppGroupUrl } from "../courseWhatsAppGroup";
import { EnrollSuccess } from "./EnrollSuccess";
import { type DetailTab } from "./CourseDetailTabs";
import { CourseDialogOverview } from "./CourseDialogOverview";
import { CourseWaitlistBox } from "./CourseWaitlistBox";
import { CourseRegistrationActions, type RegistrationAction } from "./CourseRegistrationActions";

type Phase = "detail" | "success" | "error";

interface CourseDialogProps {
  course: AcademyCourse | null;
  enrolled: boolean;
  onClose: () => void;
  onEnrolled: (courseId: string) => void;
  availabilityEnabled?: boolean;
  shareUrl?: string;
  shareSubject?: string;
  shareText?: string;
  registrationActions?: RegistrationAction[];
}

const isLoggedIn = () => getSession().isLoggedIn;

export const CourseDialog: React.FC<CourseDialogProps> = ({
  course,
  enrolled,
  onClose,
  onEnrolled,
  availabilityEnabled = true,
  shareUrl,
  shareSubject,
  shareText,
  registrationActions,
}) => {
  const { openAuth, openCart, navigate } = useSiteNav();
  const config = useSystemConfig();
  const [tab, setTab] = useState<DetailTab>("description");
  const [phase, setPhase] = useState<Phase>("detail");
  const [loading, setLoading] = useState(false);
  const [enrollmentId, setEnrollmentId] = useState<string | undefined>();
  const [error, setError] = useState("");
  const [dispo, setDispo] = useState<DisponibiliteFormationDto | null>(null);

  useEffect(() => {
    setTab("description");
    setPhase("detail");
    setLoading(false);
    setEnrollmentId(undefined);
    setError("");
    if (!course?.id) return setDispo(null);
    let alive = true;
    if (!availabilityEnabled) return setDispo(null);
    void academyCohortesApi.getAvailability(course.id).then((res) => {
      if (alive && res.ok && res.data) setDispo(res.data);
    });
    return () => {
      alive = false;
    };
  }, [availabilityEnabled, course?.id]);

  if (!course) return null;
  const whatsappGroupUrl =
    httpsWhatsAppGroupUrl(course.whatsappGroupUrl) ||
    courseWhatsAppGroupUrlFor(course.id, config.academy.courseWhatsAppGroups);

  const requireLogin = () => {
    onClose();
    openAuth();
  };

  const handleEnroll = async () => {
    if (!isLoggedIn()) return requireLogin();
    setLoading(true);
    setError("");
    const r = await academyApi.enroll(course.id);
    setLoading(false);
    if (r.status === 401) return requireLogin();
    if (r.ok || (r.status === 409 && r.data?.enrollmentId)) {
      sessionActions.markEnrolled(course.id);
      setEnrollmentId(r.data?.enrollmentId);
      setPhase("success");
      onEnrolled(course.id);
      return;
    }
    setError(
      r.status === 0
        ? "Connexion au serveur impossible. Réessayez dans un instant."
        : r.error || "Inscription impossible pour le moment.",
    );
    setPhase("error");
  };

  const handleAddToCart = () => {
    cartActions.add(
      {
        id: course.id,
        name: `Formation : ${course.title}`,
        category: "Logiciels & Licences",
        brand: "SEN AURA Academy",
        priceFCFA: course.priceFCFA,
        stock: 99,
        image: course.thumbnail || "",
        description: `Formation ${course.category} par ${course.instructor}${course.duration ? ` (${course.duration})` : ""}`,
        specs: { Niveau: course.level || "Tous niveaux", Certificat: course.certificate ? "Inclus" : "Non" },
      },
      1,
    );
    onClose();
    openCart();
  };

  const inscriptionsBloquees = dispo ? !dispo.inscriptionPossible : false;
  return (
    <Dialog open={!!course} onClose={onClose} size="xl" bare>
      <div className="p-5 sm:p-7">
        {phase === "success" ? (
          <EnrollSuccess
            course={course}
            enrollmentId={enrollmentId}
            whatsappGroupUrl={whatsappGroupUrl}
            onGoDashboard={() => {
              onClose();
              navigate("dashboard");
            }}
          />
        ) : (
          <>
            <CourseDialogOverview
              course={course}
              availabilityEnabled={availabilityEnabled}
              availability={dispo}
              shareUrl={shareUrl}
              shareSubject={shareSubject}
              shareText={shareText}
              whatsappGroupUrl={whatsappGroupUrl}
              tab={tab}
              setTab={setTab}
            />
            {phase === "error" && (
              <Notice tone="error" className="mt-4">
                {error}
              </Notice>
            )}
            {!enrolled && inscriptionsBloquees && dispo?.autoriserListeAttente && (
              <CourseWaitlistBox
                courseId={course.id}
                complet={dispo.complet}
                onError={(msg) => {
                  setError(msg);
                  setPhase("error");
                }}
              />
            )}
            <div className="sticky bottom-0 -mx-5 mt-5 flex flex-col gap-3 border-t border-ink-100 bg-white px-5 pb-1 pt-4 sm:-mx-7 sm:flex-row sm:items-center sm:px-7">
              <div className="flex items-baseline gap-2 sm:flex-1">
                {!dispo?.masquerPrix && (
                  <>
                    <span className="text-[12.5px] text-ink-500">Tarif</span>
                    <PriceDisplay amountFcfa={course.priceFCFA} className="text-[20px]" />
                  </>
                )}
              </div>
              {registrationActions ? (
                <CourseRegistrationActions actions={registrationActions} />
              ) : enrolled ? (
                <Button variant="primary" size="lg" onClick={() => (onClose(), navigate("dashboard"))}>
                  Accéder à mon espace
                </Button>
              ) : inscriptionsBloquees ? (
                <Badge tone="warning">{dispo?.complet ? "Session complète" : "Inscriptions fermées"}</Badge>
              ) : (
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  {course.priceFCFA > 0 && !dispo?.masquerPrix && (
                    <Button variant="ghost" icon={<ShoppingCart className="h-4 w-4" />} onClick={handleAddToCart}>
                      Ajouter au panier
                    </Button>
                  )}
                  <Button variant="primary" size="lg" loading={loading} onClick={handleEnroll}>
                    {course.priceFCFA > 0 ? "S'inscrire maintenant" : "Commencer gratuitement"}
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
};
