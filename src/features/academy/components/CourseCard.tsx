import React, { useState } from "react";
import { Clock, GraduationCap } from "lucide-react";
import { Badge, Button, PriceDisplay, Rating, cardClass } from "@/shared/ui";
import { AcademyCourse } from "./courseUtils";
import { cloudinaryImage } from "@/shared/utils/media";

/** Visuel d'une formation (image distante) avec repli si l'image ne charge pas. */
export const CourseThumb: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  fit?: "cover" | "contain";
}> = ({
  src,
  alt,
  className = "",
  fit = "contain",
}) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className={`flex items-center justify-center bg-navy-50 text-navy-300 ${className}`} aria-hidden="true">
        <GraduationCap className="h-10 w-10" strokeWidth={1.5} />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={cloudinaryImage(src, 960)}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${fit === "contain" ? "bg-navy-950/5 object-contain" : "object-cover"} ${className}`}
    />
  );
};

interface CourseCardProps {
  course: AcademyCourse;
  enrolled: boolean;
  onOpen: () => void;
}

/** Carte formation : horizontale sur mobile, verticale à partir de sm. */
export const CourseCard: React.FC<CourseCardProps> = ({ course, enrolled, onOpen }) => (
  <article
    className={`${cardClass} group relative flex h-full overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-raised sm:flex-col`}
  >
    {/* Filet or qui se dessine au survol (même langage visuel que les offres et l'équipe) */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 origin-left scale-x-0 bg-gold-500 transition-transform duration-500 ease-out group-hover:scale-x-100 motion-reduce:transition-none"
    />
    <button
      type="button"
      onClick={onOpen}
      className="relative block w-28 shrink-0 overflow-hidden sm:w-full"
      aria-label={`Voir la formation ${course.title}`}
    >
      <CourseThumb
        src={course.thumbnail}
        alt=""
        fit="contain"
        className="h-full min-h-[112px] w-full bg-navy-900/5 transition-transform duration-500 group-hover:scale-[1.02] sm:aspect-[16/10] sm:h-auto"
      />
      {course.duration && (
        <span className="absolute bottom-2 left-2 hidden items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11.5px] font-semibold text-navy-900 sm:inline-flex">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {course.duration}
        </span>
      )}
      {course.priceFCFA <= 0 && (
        <span className="absolute right-2 top-2 rounded-full bg-success-500 px-2.5 py-1 text-[11px] font-extrabold text-white">
          GRATUIT
        </span>
      )}
    </button>

    <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
      <span className="hidden sm:block">
        <Badge tone="info">{course.category}</Badge>
      </span>
      <button type="button" onClick={onOpen} className="text-left sm:mt-2">
        <h3 className="line-clamp-2 text-[14.5px] font-bold leading-snug text-navy-900 group-hover:text-navy-700 sm:text-[15.5px]">
          {course.title}
        </h3>
      </button>
      <Rating value={course.rating} count={course.reviewsCount} className="mt-1" />
      <p className="mt-0.5 hidden truncate text-[12.5px] text-ink-500 sm:block">par {course.instructor}</p>

      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <PriceDisplay amountFcfa={course.priceFCFA} className="text-[14px] sm:text-[16px]" />
        {enrolled ? (
          <Badge tone="success">Inscrit</Badge>
        ) : (
          <Button variant="secondary" size="sm" onClick={onOpen} className="h-8 px-3.5 sm:h-9 sm:px-4">
            {course.priceFCFA > 0 ? "S'inscrire" : "Commencer"}
          </Button>
        )}
      </div>
    </div>
  </article>
);
