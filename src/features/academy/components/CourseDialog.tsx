import React, { useEffect, useState } from "react";
import { Award, BarChart3, CheckCircle2, Clock, MessageCircle, ShoppingCart, Users } from "lucide-react";
import { Badge, Button, Dialog, EmptyState, Notice, PriceDisplay, Rating, Tabs, UserAvatar } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { store } from "@/shared/state/store";
import { getAuthToken } from "@/services/api/transport/token";
import { academyApi } from "@/services/api/endpoints/academy";
import { generateCoursePaymentWhatsAppMsg, redirectToWhatsAppPayment } from "@/services/notifications/whatsappHelper";
import { AcademyCourse } from "./courseUtils";
import { CourseThumb } from "./CourseCard";

type DetailTab = "description" | "avis";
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

  const description =
    course.description ||
    `Formation ${course.category} animée par ${course.instructor}${course.instructorRole ? `, ${course.instructorRole}` : ""}. ` +
      `Cours pratiques, supports téléchargeables et accompagnement par l'équipe pédagogique SEN AURA Academy${course.duration ? ` sur ${course.duration}` : ""}.`;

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
                <Button variant="secondary" icon={<MessageCircle className="h-4 w-4" />} onClick={handlePay}>
                  Payer par Wave / Orange Money
                </Button>
              )}
              <Button
                variant="primary"
                onClick={() => {
                  onClose();
                  navigate("dashboard");
                }}
              >
                Aller à mon espace
              </Button>
            </div>
          </div>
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

            <Tabs<DetailTab>
              className="mt-5"
              value={tab}
              onChange={setTab}
              items={[
                { id: "description", label: "Description" },
                { id: "avis", label: `Avis${course.reviews.length ? ` (${course.reviews.length})` : ""}` },
              ]}
            />

            <div className="min-h-[120px] pt-4">
              {tab === "description" ? (
                <div className="space-y-4">
                  <p className="text-[14.5px] leading-relaxed text-ink-700">{description}</p>
                  {course.curriculum.length > 0 && (
                    <div>
                      <h3 className="text-[14px] font-bold text-navy-900">Programme</h3>
                      <ol className="mt-2 space-y-1.5">
                        {course.curriculum.map((m, i) => (
                          <li key={`${i}-${m}`} className="flex gap-2.5 text-[13.5px] text-ink-700">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-50 text-[11px] font-bold text-navy-700">
                              {i + 1}
                            </span>
                            {m}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              ) : course.reviews.length ? (
                <ul className="divide-y divide-ink-100">
                  {course.reviews.map((r, i) => (
                    <li key={i} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold text-navy-900">{r.author}</span>
                        <Rating value={r.rating} />
                      </div>
                      <p className="mt-1 text-[13.5px] text-ink-700">{r.comment}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title="Aucun avis pour le moment"
                  text="Les avis des apprenants apparaîtront ici après les premières sessions."
                />
              )}
            </div>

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
