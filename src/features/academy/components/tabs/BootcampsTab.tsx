import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, Rocket } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";
import { Badge, Button, Card, EmptyState } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { openExternal } from "@/services/notifications";
import { CourseCard } from "../CourseCard";
import { CourseDialog } from "../CourseDialog";
import { bootcampRegistrationActions, bootcampToCourse } from "./bootcampView";
import { BootcampApplicationDialog } from "./BootcampApplicationDialog";
import { pathForTab, SITE_ORIGIN } from "@/shared/routes";

export const BootcampsTab: React.FC = () => {
  const { navigate } = useSiteNav();
  const config = useSystemConfig();
  const bootcampsConfig = config.academy.bootcamps;
  const bootcamps = (bootcampsConfig.items ?? []).filter((b) => b.active !== false);
  const perks = (bootcampsConfig.perks ?? []).filter((p) => p.trim().length > 0);
  const bootcampGridClass =
    bootcamps.length === 1
      ? "grid-cols-1"
      : bootcamps.length === 2
        ? "mx-auto max-w-5xl grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
  const [track, setTrack] = useState<string | null>(null);
  const [selectedBootcamp, setSelectedBootcamp] = useState<(typeof bootcamps)[number] | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<ReturnType<typeof bootcampToCourse> | null>(null);
  const sharedBootcampHandled = useRef(false);

  useEffect(() => {
    if (sharedBootcampHandled.current) return;
    const sharedId = new URLSearchParams(window.location.search).get("bootcamp");
    if (!sharedId) {
      sharedBootcampHandled.current = true;
      return;
    }
    const bootcamp = bootcamps.find((item) => item.id === sharedId);
    if (!bootcamp) return;
    sharedBootcampHandled.current = true;
    setSelectedBootcamp(bootcamp);
    setSelectedCourse(bootcampToCourse(bootcamp));
  }, [bootcamps]);

  const open = (title: string) => setTrack(title);

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h2 className="font-display text-[24px] font-extrabold text-navy-900 lg:text-[28px]">
          {bootcampsConfig.title}
        </h2>
        {bootcampsConfig.subtitle && <p className="mt-1 text-[15px] text-ink-600">{bootcampsConfig.subtitle}</p>}
        {perks.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {perks.map((p) => (
              <li key={p}>
                <Badge tone="info">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {p}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>

      {bootcamps.length > 0 ? (
        <ul className={`grid gap-4 ${bootcampGridClass}`}>
          {bootcamps.map((bootcamp) => {
            const course = bootcampToCourse(bootcamp);
            return (
              <li
                key={course.id || course.title}
                className={bootcamps.length === 1 ? "mx-auto w-full max-w-2xl" : undefined}
              >
                <CourseCard
                  course={course}
                  enrolled={false}
                  availabilityEnabled={false}
                  itemLabel="bootcamp"
                  shareUrl={`${SITE_ORIGIN}${pathForTab("academy", { bootcamp: bootcamp.id })}`}
                  shareText={`SEN AURA TECH — ${bootcamp.title}. Découvrez le bootcamp :`}
                  primaryLabel="Voir"
                  onOpen={() => {
                    setSelectedBootcamp(bootcamp);
                    setSelectedCourse(course);
                  }}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          icon={<Rocket className="h-7 w-7" />}
          title="Aucun bootcamp ouvert pour le moment"
          text="De nouvelles cohortes seront bientôt annoncées. Contactez-nous ou découvrez nos formations continues."
        />
      )}

      <Card padding="lg" className="flex flex-col items-start gap-4 bg-gold-50 sm:flex-row sm:items-center">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
          <Rocket className="h-6 w-6" />
        </span>
        <div className="flex-1">
          <p className="text-[17px] font-bold text-navy-900">Programme « 1 semaine = 1 application = 1 solution »</p>
          <p className="text-[13.5px] text-ink-600">
            Chaque semaine, une application concrète construite de bout en bout.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => navigate("une_semaine_une_solution")}
          iconRight={<ArrowRight className="h-4 w-4" />}
        >
          Découvrir
        </Button>
      </Card>

      {selectedCourse && selectedBootcamp && (
        <CourseDialog
          course={selectedCourse}
          enrolled={false}
          availabilityEnabled={false}
          shareUrl={`${SITE_ORIGIN}${pathForTab("academy", { bootcamp: selectedBootcamp.id })}`}
          shareSubject={`le bootcamp « ${selectedBootcamp.title} »`}
          shareText={`SEN AURA TECH — ${selectedBootcamp.title}. Découvrez le bootcamp :`}
          registrationActions={bootcampRegistrationActions(
            selectedBootcamp,
            () => {
              setSelectedCourse(null);
              setSelectedBootcamp(null);
              open(selectedBootcamp.title);
            },
            (url) => openExternal(url.trim()),
          )}
          onClose={() => {
            setSelectedCourse(null);
            setSelectedBootcamp(null);
          }}
          onEnrolled={() => undefined}
        />
      )}

      <BootcampApplicationDialog track={track} onClose={() => setTrack(null)} />
    </div>
  );
};
