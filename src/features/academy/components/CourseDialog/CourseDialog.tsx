import React, { useEffect, useState } from "react";
import { Award, BarChart3, Clock, Maximize2, ShoppingCart, Users } from "lucide-react";
import { Badge, Button, Dialog, Notice, PriceDisplay, Rating, UserAvatar } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { cartActions, getSession, sessionActions } from "@/shared/shell";
import { academyApi } from "@/services/api/endpoints/academy";
import { academyCohortesApi, type DisponibiliteFormationDto } from "@/services/api/endpoints/academyCohortes";
import { AcademyCourse } from "../courseUtils";
import { CourseThumb } from "../CourseCard";
import { EnrollSuccess } from "./EnrollSuccess";
import { CourseDetailTabs, type DetailTab } from "./CourseDetailTabs";
import { PosterZoomModal } from "./PosterZoomModal";
import { CourseWaitlistBox } from "./CourseWaitlistBox";
import { ShareRow } from "@/shared/components/ShareButtons";
import { pathForTab, SITE_ORIGIN } from "@/shared/routes";

const courseUrl = (id: string) => `${SITE_ORIGIN}${pathForTab("academy", { formation: id })}`;

type Phase = "detail" | "success" | "error";

interface CourseDialogProps {
  course: AcademyCourse | null;
  enrolled: boolean;
  onClose: () => void;
  onEnrolled: (courseId: string) => void;
}

const isLoggedIn = () => getSession().isLoggedIn;

export const CourseDialog: React.FC<CourseDialogProps> = ({ course, enrolled, onClose, onEnrolled }) => {
  const { openAuth, openCart, navigate } = useSiteNav();
  const [tab, setTab] = useState<DetailTab>("description");
  const [phase, setPhase] = useState<Phase>("detail");
  const [loading, setLoading] = useState(false);
  const [enrollmentId, setEnrollmentId] = useState<string | undefined>();
  const [error, setError] = useState("");
  const [dispo, setDispo] = useState<DisponibiliteFormationDto | null>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setTab("description");
    setPhase("detail");
    setLoading(false);
    setEnrollmentId(undefined);
    setError("");
    setZoomed(false);
    if (!course?.id) return setDispo(null);
    let alive = true;
    void academyCohortesApi.getAvailability(course.id).then((res) => {
      if (alive && res.ok && res.data) setDispo(res.data);
    });
    return () => {
      alive = false;
    };
  }, [course?.id]);

  if (!course) return null;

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
    cartActions.add({
      id: course.id, name: `Formation : ${course.title}`, category: "Logiciels & Licences", brand: "SEN AURA Academy",
      priceFCFA: course.priceFCFA, stock: 99, image: course.thumbnail || "",
      description: `Formation ${course.category} par ${course.instructor}${course.duration ? ` (${course.duration})` : ""}`,
      specs: { Niveau: course.level || "Tous niveaux", Certificat: course.certificate ? "Inclus" : "Non" },
    }, 1);
    onClose();
    openCart();
  };

  const inscriptionsBloquees = dispo ? !dispo.inscriptionPossible : false;
  const countLabel = dispo && dispo.capaciteMax != null
    ? `${dispo.placesOccupees}/${dispo.capaciteMax} places occupées (${dispo.placesRestantes ?? 0} restantes)`
    : `${dispo?.confirmes ?? course.studentsCount} inscrit${(dispo?.confirmes ?? course.studentsCount) > 1 ? "s" : ""}`;
  const meta = [
    course.duration && { icon: <Clock className="h-4 w-4" />, label: course.duration },
    course.level && { icon: <BarChart3 className="h-4 w-4" />, label: course.level },
    { icon: <Users className="h-4 w-4" />, label: countLabel },
    course.certificate && { icon: <Award className="h-4 w-4" />, label: "Certificat inclus" },
  ].filter(Boolean) as { icon: React.ReactNode; label: string }[];

  return (
    <Dialog open={!!course} onClose={onClose} size="lg" bare>
      <div className="relative overflow-hidden bg-navy-950">
        <CourseThumb src={course.thumbnail} alt={course.title} fit="contain" className="h-64 w-full sm:h-80" />
        {course.thumbnail && (
          <button
            type="button"
            onClick={() => setZoomed(true)}
            className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[12px] font-semibold text-navy-900 shadow-card transition hover:bg-white"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            Voir l&apos;affiche en grand
          </button>
        )}
      </div>

      <PosterZoomModal open={zoomed} src={course.thumbnail} title={course.title} onClose={() => setZoomed(false)} />

      <div className="p-5 sm:p-7">
        {phase === "success" ? (
          <EnrollSuccess
            course={course}
            enrollmentId={enrollmentId}
            onGoDashboard={() => {
              onClose();
              navigate("dashboard");
            }}
          />
        ) : (
          <>
            <Badge tone="info">{course.category}</Badge>
            <h2 className="mt-2 pr-6 text-[20px] font-extrabold leading-tight text-navy-900 sm:text-[24px]">{course.title}</h2>
            <Rating value={course.rating} count={course.reviewsCount} className="mt-2" />
            <ul className="mt-4 flex flex-wrap gap-2 text-[12.5px] font-medium text-navy-900">
              {meta.map((m) => (
                <li key={m.label} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-100 bg-ink-50/80 px-2.5 py-1"><span className="text-navy-700">{m.icon}</span>{m.label}</li>
              ))}
            </ul>
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-ink-50 p-3">
              <UserAvatar name={course.instructor} src={course.instructorAvatar} size={40} />
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-navy-900">{course.instructor}</p>
                {course.instructorRole && <p className="truncate text-[12.5px] text-ink-600">{course.instructorRole}</p>}
              </div>
            </div>
            <CourseDetailTabs course={course} tab={tab} setTab={setTab} />
            <ShareRow
              className="mt-4 border-t border-ink-100 pt-3"
              url={courseUrl(course.id)}
              subject={`la formation « ${course.title} »`}
              text={`Formation SEN AURA Academy : ${course.title}${course.duration ? ` (${course.duration})` : ""}. Découvrez et inscrivez-vous ici :`}
            />
            {phase === "error" && <Notice tone="error" className="mt-4">{error}</Notice>}
            {!enrolled && inscriptionsBloquees && dispo?.autoriserListeAttente && (
              <CourseWaitlistBox courseId={course.id} complet={dispo.complet} onError={(msg) => { setError(msg); setPhase("error"); }} />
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
              {enrolled ? (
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
