import React, { useEffect, useState } from "react";
import { Award, BarChart3, Clock, ShoppingCart, Users } from "lucide-react";
import { Badge, Button, Dialog, Notice, PriceDisplay, Rating, UserAvatar } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { store } from "@/shared/state/store";
import { getAuthToken } from "@/services/api/transport/token";
import { academyApi } from "@/services/api/endpoints/academy";
import { generateCoursePaymentWhatsAppMsg, redirectToWhatsAppPayment } from "@/services/notifications/whatsappHelper";
import { AcademyCourse } from "../courseUtils";
import { CourseThumb } from "../CourseCard";
import { EnrollSuccess } from "./EnrollSuccess";
import { CourseDetailTabs, type DetailTab } from "./CourseDetailTabs";

type Phase = "detail" | "success" | "error";

interface CourseDialogProps {
  course: AcademyCourse | null;
  enrolled: boolean;
  onClose: () => void;
  onEnrolled: (courseId: string) => void;
}

const isLoggedIn = () => store.isLoggedIn || !!getAuthToken();

/** Fiche formation + inscription, dans la fenêtre partagée. */
export const CourseDialog: React.FC<CourseDialogProps> = ({ course, enrolled, onClose, onEnrolled }) => {
  const { openAuth, openCart, navigate } = useSiteNav();
  const [tab, setTab] = useState<DetailTab>("description");
  const [phase, setPhase] = useState<Phase>("detail");
  const [loading, setLoading] = useState(false);
  const [enrollmentId, setEnrollmentId] = useState<string | undefined>();
  const [error, setError] = useState("");

  useEffect(() => {
    setTab("description");
    setPhase("detail");
    setLoading(false);
    setEnrollmentId(undefined);
    setError("");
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
    if (r.ok || r.status === 409) {
      // 409 : déjà inscrit — l'inscription existe bel et bien côté serveur
      store.enrollCourse(course.id);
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

  const handlePay = () => {
    redirectToWhatsAppPayment(
      generateCoursePaymentWhatsAppMsg({
        courseTitle: course.title,
        priceFCFA: course.priceFCFA,
        studentName: store.currentUser.fullName || "Apprenant(e)",
        studentPhone: store.currentUser.phone || "",
        level: course.level,
        enrollmentRef: enrollmentId,
      }),
    );
  };

  const handleAddToCart = () => {
    store.addToCart(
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

  const meta = [
    course.duration && { icon: <Clock className="h-4 w-4" />, label: course.duration },
    course.level && { icon: <BarChart3 className="h-4 w-4" />, label: course.level },
    {
      icon: <Users className="h-4 w-4" />,
      label: `${course.studentsCount} inscrit${course.studentsCount > 1 ? "s" : ""}`,
    },
    course.certificate && { icon: <Award className="h-4 w-4" />, label: "Certificat inclus" },
  ].filter(Boolean) as { icon: React.ReactNode; label: string }[];

  return (
    <Dialog open={!!course} onClose={onClose} size="lg" bare>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-3 h-9 w-9 rounded-full bg-white/90 shadow-card"
      />
      <CourseThumb src={course.thumbnail} alt={course.title} className="h-48 w-full sm:h-60" />

      <div className="p-5 sm:p-7">
        {phase === "success" ? (
          <EnrollSuccess
            course={course}
            enrollmentId={enrollmentId}
            onPay={handlePay}
            onGoDashboard={() => {
              onClose();
              navigate("dashboard");
            }}
          />
        ) : (
          <>
            <Badge tone="info">{course.category}</Badge>
            <h2 className="mt-2 pr-6 text-[20px] font-extrabold leading-tight text-navy-900 sm:text-[24px]">
              {course.title}
            </h2>
            <Rating value={course.rating} count={course.reviewsCount} className="mt-2" />

            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-ink-600">
              {meta.map((m) => (
                <li key={m.label} className="inline-flex items-center gap-1.5">
                  <span className="text-navy-700">{m.icon}</span>
                  {m.label}
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-ink-50 p-3">
              <UserAvatar name={course.instructor} src={course.instructorAvatar} size={40} />
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-navy-900">{course.instructor}</p>
                {course.instructorRole && (
                  <p className="truncate text-[12.5px] text-ink-600">{course.instructorRole}</p>
                )}
              </div>
            </div>

            <CourseDetailTabs course={course} tab={tab} setTab={setTab} />

            {phase === "error" && (
              <Notice tone="error" className="mt-4">
                {error}
              </Notice>
            )}

            <div className="sticky bottom-0 -mx-5 mt-5 flex flex-col gap-3 border-t border-ink-100 bg-white px-5 pb-1 pt-4 sm:-mx-7 sm:flex-row sm:items-center sm:px-7">
              <div className="flex items-baseline gap-2 sm:flex-1">
                <span className="text-[12.5px] text-ink-500">Tarif</span>
                <PriceDisplay amountFcfa={course.priceFCFA} className="text-[20px]" />
              </div>
              {enrolled ? (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => {
                    onClose();
                    navigate("dashboard");
                  }}
                >
                  Accéder à mon espace
                </Button>
              ) : (
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  {course.priceFCFA > 0 && (
                    <Button variant="ghost" icon={<ShoppingCart className="h-4 w-4" />} onClick={handleAddToCart}>
                      Ajouter au panier
                    </Button>
                  )}
                  <Button variant="primary" size="lg" loading={loading} onClick={handleEnroll}>
                    S'inscrire maintenant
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
