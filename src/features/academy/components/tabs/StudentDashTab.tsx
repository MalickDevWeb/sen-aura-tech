/**
 * « Mes formations » : formations Academy auxquelles l'utilisateur connecté est inscrit.
 * Source : GET /api/courses/my-enrollments (persistant, survit au rechargement). Les formations passées en prop
 * (ancien filtrage du store) ne servent que de complément tant que le serveur n'a pas répondu.
 * Utilisé par l'espace Client (onglet Mes formations).
 */
import React, { useMemo, useState } from "react";
import Image from "next/image";
import { Award, BookOpen, GraduationCap, PlayCircle } from "lucide-react";
import { Badge, Button, Card, EmptyState, Notice } from "@/shared/ui";
import { useMyEnrollments } from "../../hooks/useMyEnrollments";
import { certificatesApi } from "@/services/api/endpoints/certificates";
import { openCertificate } from "@/features/documents";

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
  pendingPayment: boolean;
}

const clampPercent = (p: number) => Math.max(0, Math.min(100, Math.round(p)));
/** Formations du store (complément, forme libre) : progression seulement si elle est connue. */
const progressOf = (c: any): number | null => {
  const p = Number(c.progress ?? c.progressPercent);
  return Number.isFinite(p) ? clampPercent(p) : null;
};

export const StudentDashTab: React.FC<StudentDashTabProps> = ({ courses = [], onBrowseCatalog, onOpenCourse }) => {
  const { enrollments, loading, error } = useMyEnrollments();

  const rows = useMemo<Row[]>(() => {
    const fromServer: Row[] = enrollments.map((e) => ({
      id: e.courseId,
      title: e.course.title,
      category: e.course.category,
      instructorName: e.course.instructorName,
      cover: e.course.thumbnail || undefined,
      progress: clampPercent(e.progressPercent),
      certificateId: e.certificateId,
      pendingPayment: e.paymentStatus === "EN_ATTENTE",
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
            {c.certificateId && <CertificateButton number={c.certificateId} category={c.category} />}
            {!c.certificateId && c.progress !== null && c.progress >= 100 && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-600">
                <Award className="h-4 w-4" aria-hidden="true" /> Formation terminée · certificat en cours de délivrance
              </p>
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
  );
};

/** Certificat délivré : numéro + ouverture du certificat officiel (données publiques vérifiées par le serveur). */
const CertificateButton: React.FC<{ number: string; category?: string }> = ({ number, category }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const show = async () => {
    setLoading(true);
    setError("");
    try {
      const r = await certificatesApi.verify(number);
      const cert = r.ok && r.data?.valid ? r.data.certificate : null;
      if (!cert) {
        setError("Certificat indisponible pour le moment. Réessayez dans un instant.");
        return;
      }
      openCertificate({
        id: cert.certificateNumber,
        studentName: cert.studentName,
        courseTitle: cert.courseTitle,
        issueDate: cert.issueDate,
        scoreOrMention: cert.scoreOrMention,
        instructorName: cert.instructorName,
        instructorTitle: cert.instructorTitle,
        hoursCount: cert.hoursCount,
        category: cert.category || category || cert.badgeTitle,
      });
    } catch {
      setError("Connexion impossible. Réessayez dans un instant.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="mt-3 flex flex-col items-start gap-2">
      <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-success-500">
        <Award className="h-4 w-4 shrink-0" aria-hidden="true" /> Certificat n° {number}
      </p>
      <Button size="sm" variant="outline" icon={<Award className="h-4 w-4" />} loading={loading} onClick={show}>
        Voir mon certificat
      </Button>
      {error && <p className="text-[12px] text-danger-500">{error}</p>}
    </div>
  );
};
