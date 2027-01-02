import React, { useEffect, useMemo, useRef, useState } from "react";
import { sessionData } from "@/shared/shell";
import { ArrowRight, Award, Briefcase, GraduationCap, Rocket } from "lucide-react";
import { useModulePage } from "@/config/system-config";
import { Button, Container, PageHero, Tabs } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { useAcademyCourses } from "../hooks/useAcademyCourses";
import { useMyEnrollments } from "../hooks/useMyEnrollments";
import { AcademyCourse, normalizeCourse } from "../components/courseUtils";
import { CourseDialog } from "../components/CourseDialog";
import { FormationsTab } from "../components/tabs/FormationsTab";
import { BootcampsTab } from "../components/tabs/BootcampsTab";
import { CertifsTab } from "../components/tabs/CertifsTab";
import { CarriereTab } from "../components/tabs/CarriereTab";
import { useSiteBanner } from "@/shared/shell";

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

/** Bannière de marque ; remplaçable depuis Administration → Visuels du site. */
const BANNER = {
  src: "/images/banners/academy-large.webp",
  alt: "SEN AURA Academy : apprenez, progressez, construisez votre carrière. Formations en ligne et présentielles, certifications reconnues, accompagnement carrière.",
  width: 2170,
  height: 725,
};

/**
 * Page publique SEN AURA Academy. Les espaces apprenant / formateur
 * (StudentDashTab, InstructorDashTab) relèvent du tableau de bord connecté.
 * La devise vient de useSiteNav() via PriceDisplay ; la prop est gardée pour App.tsx.
 */

export const AcademyPage: React.FC<AcademyViewProps> = () => {
  const { navigate } = useSiteNav();
  const { courses: rawCourses, isLoading } = useAcademyCourses();
  const courses = useMemo(() => rawCourses.map(normalizeCourse).filter((c): c is AcademyCourse => !!c), [rawCourses]);

  // Lien du QR d'un certificat (/academy?certificat=N°) ou lien partagé (/academy?formation=ID).
  const [tab, setTab] = useState<AcademyTab>("formations");
  const [activeCourse, setActiveCourse] = useState<AcademyCourse | null>(null);
  const sharedCourseHandled = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("certificat")) setTab("certifications");
    if (params.get("bootcamp")) setTab("bootcamps");
  }, []);
  useEffect(() => {
    if (sharedCourseHandled.current || !courses.length) return;
    const sharedId = new URLSearchParams(window.location.search).get("formation");
    if (!sharedId) return;
    const match = courses.find((c) => c.id === sharedId);
    if (match) {
      sharedCourseHandled.current = true;
      setTab("formations");
      setActiveCourse(match);
    }
  }, [courses]);
  const [enrolledIds, setEnrolledIds] = useState<string[]>(() => [...sessionData.enrolledCourseIds]);
  // Inscriptions enregistrées côté serveur (session restaurée après rechargement comprise)
  const { enrollments } = useMyEnrollments();
  useEffect(() => {
    if (enrollments.length) setEnrolledIds((ids) => [...new Set([...ids, ...enrollments.map((e) => e.courseId)])]);
  }, [enrollments]);
  const sectionRef = useRef<HTMLDivElement>(null);

  const goTo = (next: AcademyTab) => {
    setTab(next);
    requestAnimationFrame(() => sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const page = useModulePage("academy");
  const banner = useSiteBanner("banniere.academy", BANNER);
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
        banner={page.image ? undefined : banner}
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
