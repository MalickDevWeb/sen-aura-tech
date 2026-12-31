/**
 * « Mes formations » : formations Academy auxquelles l'utilisateur connecté est inscrit.
 * Source : GET /api/courses/my-enrollments (persistant, survit au rechargement). Les formations passées en prop
 * (ancien filtrage du store) ne servent que de complément tant que le serveur n'a pas répondu.
 * Utilisé par l'espace Client (onglet Mes formations).
 */
import React, { useMemo, useState } from "react";
import Image from "next/image";
import { Award, BookOpen, GraduationCap, PlayCircle, Wallet } from "lucide-react";
import { Badge, Button, Card, EmptyState, Notice } from "@/shared/ui";
import { useMyEnrollments } from "../../hooks/useMyEnrollments";
import { CertificateButton } from "./CertificateButton";
import { PayEnrollmentDialog, type EnrollmentToPay } from "./PayEnrollmentDialog";

interface StudentDashTabProps {
  /** Complément facultatif (formations du store) ; la liste affichée vient du serveur. */
  courses?: any[];
  onBrowseCatalog?: () => void;
  onOpenCourse?: (courseId: string) => void;
}

interface Row {
  id: string;
  title: string;
  category?: string;
  instructorName?: string;
  cover?: string;
  progress: number | null;
  certificateId?: string;
  certificateRevoked?: boolean;
  restartRequired?: boolean;
  pendingPayment: boolean;
  /** Inscription à régler (Payer) : référence et montant */
  toPay?: EnrollmentToPay;
}

const clampPercent = (p: number) => Math.max(0, Math.min(100, Math.round(p)));
/** Formations du store (complément, forme libre) : progression seulement si elle est connue. */
const progressOf = (c: any): number | null => {
  const p = Number(c.progress ?? c.progressPercent);
  return Number.isFinite(p) ? clampPercent(p) : null;
};

export const StudentDashTab: React.FC<StudentDashTabProps> = ({ courses = [], onBrowseCatalog, onOpenCourse }) => {
  const { enrollments, loading, error, reload } = useMyEnrollments();
  const [paying, setPaying] = useState<EnrollmentToPay | null>(null);

  const rows = useMemo<Row[]>(() => {
    const fromServer: Row[] = enrollments.map((e) => ({
      id: e.courseId,
      title: e.course.title,
      category: e.course.category,
      instructorName: e.course.instructorName,
      cover: e.course.thumbnail || undefined,
      progress: clampPercent(e.progressPercent),
      certificateId: e.certificateId,
      certificateRevoked: e.certificateRevoked,
      restartRequired: e.restartRequired,
      pendingPayment: e.paymentStatus === "EN_ATTENTE",
      toPay:
        e.paymentStatus === "EN_ATTENTE" && e.course.priceFCFA > 0
          ? { enrollmentId: e.id, title: e.course.title, amountFCFA: e.course.priceFCFA }
          : undefined,
    }));
    const known = new Set(fromServer.map((r) => r.id));
    const extra: Row[] = courses
      .filter((c) => c?.id && !known.has(String(c.id)))
      .map((c) => ({
        id: String(c.id),
        title: c.title,
        category: c.category,
        instructorName: c.instructorName || c.instructor,
        cover: c.thumbnail || c.mainMediaUrl,
        progress: progressOf(c),
        pendingPayment: false,
      }));
    return [...fromServer, ...extra];
  }, [enrollments, courses]);

  if (loading && rows.length === 0) {
    return (
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-busy="true" aria-label="Chargement de vos formations">
        {[0, 1].map((i) => (
          <li key={i} className="h-32 animate-pulse rounded-2xl bg-ink-50" />
        ))}
      </ul>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="Vous n'êtes inscrit à aucune formation"
          text="Développement, IA, réseaux, cloud : découvrez les formations certifiantes de SEN AURA Academy."
          action={
            onBrowseCatalog && (
              <Button size="sm" onClick={onBrowseCatalog}>
                Parcourir le catalogue
              </Button>
            )
          }
        />
      </div>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2" data-testid="my-courses">
        {rows.map((c) => (
          <Card as="li" key={c.id} padding="sm" className="flex gap-4">
            {c.cover ? (
              <Image
                src={c.cover}
                alt=""
                width={96}
                height={96}
                unoptimized
                className="h-24 w-24 shrink-0 rounded-xl object-cover"
              />
            ) : (
              <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                <GraduationCap className="h-8 w-8" aria-hidden="true" />
              </span>
            )}
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex flex-wrap gap-1.5">
                {c.category && <Badge tone="gold">{c.category}</Badge>}
                {c.pendingPayment && <Badge tone="warning">Paiement en attente</Badge>}
              </div>
              <h3 className="mt-1.5 line-clamp-2 text-[15px] font-bold leading-snug text-navy-900">{c.title}</h3>
              {c.instructorName && (
                <p className="mt-0.5 truncate text-[12.5px] text-ink-600">Formateur : {c.instructorName}</p>
              )}
              {c.progress !== null && (
                <div className="mt-2">
                  <div className="flex justify-between text-[12px] text-ink-600">
                    <span>Progression</span>
                    <span className="font-semibold text-navy-900">{c.progress} %</span>
                  </div>
                  <div
                    className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-100"
                    role="progressbar"
                    aria-valuenow={c.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progression ${c.title}`}
                  >
                    <div
                      className={`h-full rounded-full ${c.progress >= 100 ? "bg-success-500" : "bg-gold-500"}`}
                      style={{ width: `${c.progress}%` }}
                    />
                  </div>
                </div>
              )}
              {c.certificateId && !c.certificateRevoked && (
                <CertificateButton number={c.certificateId} category={c.category} />
              )}
              {c.certificateRevoked && (
                <p className="mt-2 text-[12.5px] font-semibold text-amber-800">Certificat révoqué · non valide</p>
              )}
              {c.restartRequired && (
                <Notice tone="info">
                  Votre progression a été réinitialisée. Vous pouvez reprendre cette formation depuis le début.
                </Notice>
              )}
              {!c.certificateId && !c.certificateRevoked && c.progress !== null && c.progress >= 100 && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-600">
                  <Award className="h-4 w-4" aria-hidden="true" /> Formation terminée · certificat en cours de
                  délivrance
                </p>
              )}
              {c.toPay && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-3 self-start"
                  icon={<Wallet className="h-4 w-4" />}
                  onClick={() => setPaying(c.toPay!)}
                >
                  Payer
                </Button>
              )}
              {onOpenCourse && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="-ml-4 mt-auto self-start"
                  icon={<PlayCircle className="h-4 w-4" />}
                  onClick={() => onOpenCourse(c.id)}
                >
                  Continuer
                </Button>
              )}
            </div>
          </Card>
        ))}
      </ul>
      <PayEnrollmentDialog
        enrollment={paying}
        onClose={() => {
          setPaying(null);
          void reload();
        }}
      />
    </>
  );
};
