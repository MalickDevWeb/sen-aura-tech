import React, { useEffect, useState } from "react";
import { Award, BarChart3, Clock, Maximize2, ShoppingCart, Users, X } from "lucide-react";
import { Badge, Button, Dialog, Notice, PriceDisplay, Rating, UserAvatar } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { cartActions, getSession, sessionActions } from "@/shared/shell";
import { academyApi } from "@/services/api/endpoints/academy";
import { academyCohortesApi, type DisponibiliteFormationDto } from "@/services/api/endpoints/academyCohortes";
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

/** Session connue du store (connexion ou `GET /api/auth/session`) : aucun jeton n'est lisible côté navigateur. */
const isLoggedIn = () => getSession().isLoggedIn;

/** Fiche formation + inscription, dans la fenêtre partagée. */
export const CourseDialog: React.FC<CourseDialogProps> = ({ course, enrolled, onClose, onEnrolled }) => {
  const { openAuth, openCart, navigate } = useSiteNav();
  const [tab, setTab] = useState<DetailTab>("description");
  const [phase, setPhase] = useState<Phase>("detail");
  const [loading, setLoading] = useState(false);
  const [enrollmentId, setEnrollmentId] = useState<string | undefined>();
  const [error, setError] = useState("");
  const [dispo, setDispo] = useState<DisponibiliteFormationDto | null>(null);
  const [waitName, setWaitName] = useState("");
  const [waitPhone, setWaitPhone] = useState("");
  const [waitEmail, setWaitEmail] = useState("");
  const [waitOk, setWaitOk] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setTab("description");
    setPhase("detail");
    setLoading(false);
    setEnrollmentId(undefined);
    setError("");
    setWaitOk(false);
    setZoomed(false);
    if (!course?.id) {
      setDispo(null);
      return;
    }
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
      // 409 avec enrollmentId : déjà inscrit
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

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitName.trim() || !waitPhone.trim()) {
      setError("Veuillez saisir votre nom complet et votre téléphone.");
      setPhase("error");
      return;
    }
    setLoading(true);
    setError("");
    const res = await academyCohortesApi.joinWaitlist(course.id, {
      nomComplet: waitName.trim(),
      telephone: waitPhone.trim(),
      email: waitEmail.trim() || undefined,
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error || "Impossible de rejoindre la liste d'attente.");
      setPhase("error");
      return;
    }
    setWaitOk(true);
  };

  const inscriptionsBloquees = dispo ? !dispo.inscriptionPossible : false;

  const meta = [
    course.duration && { icon: <Clock className="h-4 w-4" />, label: course.duration },
    course.level && { icon: <BarChart3 className="h-4 w-4" />, label: course.level },
    {
      icon: <Users className="h-4 w-4" />,
      label:
        dispo && dispo.capaciteMax != null
          ? `${dispo.placesOccupees}/${dispo.capaciteMax} places occupées (${dispo.placesRestantes ?? 0} restantes)`
          : `${dispo?.confirmes ?? course.studentsCount} inscrit${(dispo?.confirmes ?? course.studentsCount) > 1 ? "s" : ""}`,
    },
    course.certificate && { icon: <Award className="h-4 w-4" />, label: "Certificat inclus" },
  ].filter(Boolean) as { icon: React.ReactNode; label: string }[];

  return (
    <Dialog open={!!course} onClose={onClose} size="lg" bare>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-3 h-9 w-9 rounded-full bg-white/90 shadow-card"
      />
      <div className="relative bg-navy-950/5">
        <CourseThumb
          src={course.thumbnail}
          alt={course.title}
          fit="contain"
          className="max-h-72 w-full sm:max-h-80"
        />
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

      {zoomed && course.thumbnail && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setZoomed(false)}
          role="dialog"
          aria-modal="true"
          aria-label={course.title}
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-navy-900 shadow-lg hover:bg-white"
            aria-label="Fermer l'aperçu"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={course.thumbnail}
            alt={course.title}
            className="max-h-[90vh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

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

            {!enrolled && inscriptionsBloquees && dispo?.autoriserListeAttente && (
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                {waitOk ? (
                  <p className="text-sm font-semibold text-emerald-700">
                    Vous êtes inscrit sur la liste d'attente. Notre équipe vous contactera dès qu'une place se libère.
                  </p>
                ) : (
                  <form onSubmit={handleJoinWaitlist} className="space-y-2.5">
                    <p className="text-sm font-bold text-navy-900">
                      {dispo.complet ? "Session complète — Rejoindre la liste d'attente" : "Inscriptions fermées — Liste d'attente"}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        value={waitName}
                        onChange={(e) => setWaitName(e.target.value)}
                        placeholder="Nom complet *"
                        className="rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm"
                      />
                      <input
                        value={waitPhone}
                        onChange={(e) => setWaitPhone(e.target.value)}
                        placeholder="Téléphone *"
                        className="rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm"
                      />
                      <input
                        value={waitEmail}
                        onChange={(e) => setWaitEmail(e.target.value)}
                        placeholder="E-mail (optionnel)"
                        className="rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <Button type="submit" size="sm" variant="secondary" loading={loading}>
                      Rejoindre la liste d'attente
                    </Button>
                  </form>
                )}
              </div>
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
              ) : inscriptionsBloquees ? (
                <Badge tone="warning">
                  {dispo?.complet ? "Session complète" : "Inscriptions fermées"}
                </Badge>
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
