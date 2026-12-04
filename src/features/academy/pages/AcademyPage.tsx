import React, { useEffect, useMemo, useRef, useState } from "react";
import { sessionData } from "@/shared/shell";
import { ArrowRight, Award, Briefcase, GraduationCap, Rocket } from "lucide-react";
import { useModulePage } from "@/config/system-config";
import { Button, Container, CtaBand, PageHero, Tabs } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { useAcademyCourses } from "../hooks/useAcademyCourses";
import { useMyEnrollments } from "../hooks/useMyEnrollments";
import { AcademyCourse, normalizeCourse } from "../components/courseUtils";
import { CourseDialog } from "../components/CourseDialog";
import { FormationsTab } from "../components/tabs/FormationsTab";
import { BootcampsTab } from "../components/tabs/BootcampsTab";
import { CertifsTab, CERTIF_INPUT_ID } from "../components/tabs/CertifsTab";
import { CarriereTab } from "../components/tabs/CarriereTab";

interface AcademyViewProps {
  currency: "FCFA" | "EUR";
}

type AcademyTab = "formations" | "bootcamps" | "certifications" | "carriere";

const TABS = [
  { id: "formations" as const, label: "Formations", icon: <GraduationCap className="hidden h-4 w-4 sm:block" /> },
  { id: "bootcamps" as const, label: "Bootcamps", icon: <Rocket className="hidden h-4 w-4 sm:block" /> },
  { id: "certifications" as const, label: "Certifications", icon: <Award className="hidden h-4 w-4 sm:block" /> },
  { id: "carriere" as const, label: "Carrière", icon: <Briefcase className="hidden h-4 w-4 sm:block" /> },
];

/**
 * Page publique SEN AURA Academy. Les espaces apprenant / formateur
 * (StudentDashTab, InstructorDashTab) relèvent du tableau de bord connecté.
 * La devise vient de useSiteNav() via PriceDisplay ; la prop est gardée pour App.tsx.
 */
export const AcademyPage: React.FC<AcademyViewProps> = () => {
  const { navigate } = useSiteNav();
  const { courses: rawCourses, isLoading } = useAcademyCourses();
  const courses = useMemo(() => rawCourses.map(normalizeCourse).filter((c): c is AcademyCourse => !!c), [rawCourses]);

  // Lien du QR d'un certificat (/academy?certificat=N°) : ouvre directement l'onglet de vérification.
  const [tab, setTab] = useState<AcademyTab>("formations");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("certificat")) setTab("certifications");
  }, []);
  const [activeCourse, setActiveCourse] = useState<AcademyCourse | null>(null);
  const [enrolledIds, setEnrolledIds] = useState<string[]>(() => [...sessionData.enrolledCourseIds]);
  // Inscriptions enregistrées côté serveur (session restaurée après rechargement comprise)
  const { enrollments } = useMyEnrollments();
  useEffect(() => {
    if (enrollments.length) setEnrolledIds((ids) => [...new Set([...ids, ...enrollments.map((e) => e.courseId)])]);
  }, [enrollments]);
  const sectionRef = useRef<HTMLDivElement>(null);

  const goTo = (next: AcademyTab, focusId?: string) => {
    setTab(next);
    requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (focusId) setTimeout(() => document.getElementById(focusId)?.focus({ preventScroll: true }), 400);
    });
  };

  const page = useModulePage("academy");
  return (
    <>
      <PageHero
        title={
          page.title || (
            <>
              SEN AURA <span className="text-gold-500">Academy</span>
            </>
          )
        }
        subtitle={page.subtitle || "Apprenez. Progressez. Construisez votre carrière."}
        // Photo choisie dans Paramètres → Pages des services : elle remplace la bannière illustrée
        image={page.image || undefined}
        imageAlt="Apprenante suivant une formation en ligne"
        banner={
          page.image
            ? undefined
            : {
                src: "/images/banners/academy-large.webp",
                alt: "SEN AURA Academy : apprenez, progressez, construisez votre carrière. Formations en ligne et présentielles, certifications reconnues, accompagnement carrière.",
                width: 2170,
                height: 725,
              }
        }
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "Academy" }]}
        onNavigate={navigate}
      >
        <Button
          variant="secondary"
          size="lg"
          iconRight={<ArrowRight className="h-4 w-4" />}
          onClick={() => goTo("formations")}
        >
          Explorer les formations
        </Button>
      </PageHero>

      <Container className="py-8 lg:py-12">
        <div ref={sectionRef} className="scroll-mt-24">
          <Tabs<AcademyTab> items={TABS} value={tab} onChange={setTab} className="mb-8" />
        </div>

        <div role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
          {tab === "formations" && (
            <FormationsTab
              courses={courses}
              isLoading={isLoading}
              enrolledIds={enrolledIds}
              onOpenCourse={setActiveCourse}
            />
          )}
          {tab === "bootcamps" && <BootcampsTab />}
          {tab === "certifications" && <CertifsTab />}
          {tab === "carriere" && <CarriereTab />}
        </div>

        {tab === "certifications" ? (
          <CtaBand
            className="mt-12"
            icon={<GraduationCap className="h-6 w-6" />}
            title="Prêt à vous lancer ?"
            text="Choisissez une formation certifiante et progressez à votre rythme."
            action={
              <Button
                variant="secondary"
                onClick={() => goTo("formations")}
                iconRight={<ArrowRight className="h-4 w-4" />}
              >
                Voir les formations
              </Button>
            }
          />
        ) : (
          <CtaBand
            className="mt-12"
            icon={<Award className="h-6 w-6" />}
            title="Obtenez votre certificat"
            text="Vérifiez son authenticité par numéro."
            action={
              <Button
                variant="secondary"
                onClick={() => goTo("certifications", CERTIF_INPUT_ID)}
                iconRight={<ArrowRight className="h-4 w-4" />}
              >
                Vérifier un certificat
              </Button>
            }
          />
        )}
      </Container>

      <CourseDialog
        course={activeCourse}
        enrolled={!!activeCourse && enrolledIds.includes(activeCourse.id)}
        onClose={() => setActiveCourse(null)}
        onEnrolled={(id) => setEnrolledIds((ids) => (ids.includes(id) ? ids : [...ids, id]))}
      />
    </>
  );
};
