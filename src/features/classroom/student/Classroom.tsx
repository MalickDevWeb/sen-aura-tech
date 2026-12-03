/**
 * Apprenant : salle de classe d'une formation.
 *  - Cours : modules et leçons (vidéo, texte, PDF, lien), ressources, « Marquer comme terminée » → progression ;
 *  - Séances en direct : bouton « Rejoindre » actif 15 minutes avant le début (lien Meet / Zoom / Jitsi / Teams) ;
 *  - Devoirs & quiz : rendu (texte, lien) ou quiz corrigé tout de suite ; notes et appréciations du formateur.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Award, BookOpen, CheckCircle2, ChevronRight, Circle, ClipboardList, ExternalLink, FileText, PlayCircle, Send, Video } from "lucide-react";
import { Badge, Button, Card, CardHeader, Dialog, EmptyState, Input, Notice, Tabs, Textarea } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { ASSIGNMENT_KIND_LABELS, meetingProvider, sessionState } from "@/domains/academy";
import { submissionSchema, type ClassroomDTO, type LessonDTO, type SubmissionDTO } from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { SESSION_LABEL } from "../trainer/SessionsPanel";
import { fmtDateTime, isPdf, isVideoFile, youtubeEmbed } from "../utils";

type Assignment = ClassroomDTO["assignments"][number];

/** Lecteur d'une leçon */
const LessonView: React.FC<{ lesson: LessonDTO }> = ({ lesson }) => {
  const yt = youtubeEmbed(lesson.url);
  return (
    <div className="space-y-4">
      {lesson.type === "VIDEO" && yt && (
        <div className="aspect-video overflow-hidden rounded-2xl bg-navy-950">
          <iframe
            src={yt}
            title={lesson.title}
            className="h-full w-full"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          />
        </div>
      )}
      {lesson.type === "VIDEO" && !yt && lesson.url && isVideoFile(lesson.url) && (
        // eslint-disable-next-line jsx-a11y/media-has-caption -- vidéo de cours fournie par le formateur
        <video src={lesson.url} controls className="aspect-video w-full rounded-2xl bg-navy-950" />
      )}
      {lesson.type === "PDF" && lesson.url && (
        <div className="space-y-2">
          {isPdf(lesson.url) && <iframe src={lesson.url} title={lesson.title} className="h-[520px] w-full rounded-2xl border border-ink-200 bg-white" />}
          <a href={lesson.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-navy-900 underline">
            Ouvrir le document <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      )}
      {(lesson.type === "LIEN" || (lesson.type === "VIDEO" && lesson.url && !yt && !isVideoFile(lesson.url))) && lesson.url && (
        <a href={lesson.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-2xl border border-ink-200 bg-white p-4 hover:border-gold-400">
          <ExternalLink className="h-5 w-5 text-gold-700" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-navy-900">Ouvrir la leçon</span>
            <span className="block truncate text-[12.5px] text-ink-600">{lesson.url}</span>
          </span>
        </a>
      )}
      {lesson.type === "TEXTE" && <div className="whitespace-pre-line rounded-2xl bg-white p-5 text-[15px] leading-relaxed text-navy-900 ring-1 ring-ink-100">{lesson.content}</div>}
      {lesson.resources.length > 0 && (
        <div>
          <p className="mb-2 text-[13.5px] font-bold text-navy-900">Ressources</p>
          <ul className="space-y-1.5">
            {lesson.resources.map((r) => (
              <li key={r.id}>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[14px] font-semibold text-navy-900 hover:text-gold-700">
                  <FileText className="h-4 w-4 text-gold-700" aria-hidden="true" /> {r.title} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

/** Rendre un devoir / exercice, ou passer un quiz */
const AssignmentDialog: React.FC<{ a: Assignment | null; passingPercent: number; onClose: () => void; onDone: (s: SubmissionDTO) => void }> = ({ a, passingPercent, onClose, onDone }) => {
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [answers, setAnswers] = useState<number[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(submissionSchema);

  useEffect(() => {
    setText(a?.mySubmission?.answerText || "");
    setLink(a?.mySubmission?.link || "");
    setAnswers(a?.mySubmission?.quizAnswers || []);
    setError("");
  }, [a?.id, a?.mySubmission]);

  if (!a) return null;
  const sub = a.mySubmission;
  const locked = a.kind === "QUIZ" ? !!sub : sub?.status === "CORRIGE";

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const values = a.kind === "QUIZ" ? { quizAnswers: answers } : { answerText: text || undefined, link: link || "" };
    void submit(values, async (data) => {
      if (a.kind === "QUIZ" && answers.filter((x) => x !== undefined).length < (a.questions?.length || 0)) {
        setError("Répondez à toutes les questions avant de valider.");
        return;
      }
      setSending(true);
      const res = await classroomApi.submit(a.id, data);
      setSending(false);
      if (!res.ok || !res.data) {
        setServerErrors((res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors);
        setError(res.error || "Rendu impossible.");
        return;
      }
      onDone(res.data.submission);
    });
  };

  return (
    <Dialog open onClose={onClose} size="lg" title={a.title} description={`${ASSIGNMENT_KIND_LABELS[a.kind]} · noté sur ${a.maxScore}${a.dueAt ? ` · à rendre avant le ${fmtDateTime(a.dueAt)}` : ""}`}>
      <form onSubmit={send} noValidate className="space-y-4">
        <p className="whitespace-pre-line rounded-2xl bg-ink-50 p-4 text-[14px] leading-relaxed text-navy-900">{a.instructions}</p>

        {sub?.status === "CORRIGE" && (
          <Notice tone="success">
            Note : <strong>{sub.score} / {sub.maxScore}</strong>
            {sub.feedback ? ` — ${sub.feedback}` : ""}
          </Notice>
        )}

        {a.kind === "QUIZ" ? (
          <ol className="space-y-4">
            {(a.questions || []).map((q, qi) => (
              <li key={q.id}>
                <fieldset>
                  <legend className="mb-2 text-[14.5px] font-bold text-navy-900">
                    {qi + 1}. {q.text}
                  </legend>
                  <div className="space-y-1.5">
                    {q.options.map((o, oi) => {
                      const chosen = answers[qi] === oi;
                      const correct = locked && q.correctIndex === oi;
                      const wrong = locked && chosen && q.correctIndex !== oi;
                      return (
                        <label
                          key={oi}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-[14px] ${correct ? "border-success-500 bg-success-500/10" : wrong ? "border-danger-500 bg-danger-500/10" : chosen ? "border-navy-900 bg-navy-50" : "border-ink-200 hover:bg-ink-50"}`}
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            checked={chosen}
                            disabled={locked}
                            onChange={() => setAnswers((x) => Object.assign([...x], { [qi]: oi }))}
                            className="h-4 w-4 accent-gold-500"
                          />
                          <span className="text-navy-900">{o}</span>
                          {correct && <CheckCircle2 className="ml-auto h-4 w-4 text-success-500" aria-label="Bonne réponse" />}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              </li>
            ))}
            {!locked && <p className="text-[12.5px] text-ink-600">Une seule tentative. Seuil de réussite : {passingPercent} %.</p>}
          </ol>
        ) : (
          <>
            <Textarea
              label="Votre réponse"
              name="answerText"
              rows={6}
              maxLength={6000}
              disabled={locked}
              value={text}
              error={errors.answerText}
              onChange={(e) => {
                setText(e.target.value);
                clearError("answerText");
              }}
            />
            <Input
              label="Lien vers votre travail (facultatif)"
              name="link"
              placeholder="https://github.com/…, Google Drive…"
              disabled={locked}
              value={link}
              error={errors.link}
              onChange={(e) => {
                setLink(e.target.value);
                clearError("link");
              }}
            />
          </>
        )}

        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
          {!locked && (
            <Button type="submit" variant="secondary" loading={sending} icon={<Send className="h-4 w-4" />}>
              {a.kind === "QUIZ" ? "Valider mes réponses" : sub ? "Mettre à jour mon rendu" : "Rendre mon travail"}
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  );
};

export const Classroom: React.FC<{ courseId: string; onBack: () => void }> = ({ courseId, onBack }) => {
  const [data, setData] = useState<ClassroomDTO | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"course" | "sessions" | "work">("course");
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [working, setWorking] = useState<Assignment | null>(null);
  const [marking, setMarking] = useState(false);
  const [, tick] = useState(0);

  const load = useCallback(async () => {
    const res = await classroomApi.classroom(courseId);
    if (res.ok && res.data) {
      setData(res.data.classroom);
      setError("");
    } else setError(res.error || "Salle de classe indisponible.");
  }, [courseId]);
  useEffect(() => {
    void load();
    const t = setInterval(() => tick((n) => n + 1), 60_000); // états des séances (salle ouverte…)
    return () => clearInterval(t);
  }, [load]);

  const lessons = useMemo(() => data?.modules.flatMap((m) => m.lessons) ?? [], [data]);
  const current = lessons.find((l) => l.id === lessonId) || lessons.find((l) => !data?.completedLessonIds.includes(l.id)) || lessons[0];
  const done = (id: string) => !!data?.completedLessonIds.includes(id);
  const next = current ? lessons[lessons.findIndex((l) => l.id === current.id) + 1] : undefined;

  const markDone = async () => {
    if (!current || !data) return;
    setMarking(true);
    const res = await classroomApi.completeLesson(courseId, current.id);
    setMarking(false);
    if (res.ok && res.data) {
      setData({ ...data, progressPercent: res.data.progressPercent, completedLessonIds: res.data.completedLessonIds, certificateId: res.data.certificateId || data.certificateId });
      if (next) setLessonId(next.id);
    }
  };

  if (error)
    return (
      <div className="space-y-4">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-600 hover:text-navy-900">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Mes formations
        </button>
        <Notice tone="error">{error}</Notice>
      </div>
    );
  if (!data) return <p className="text-[14px] text-ink-500">Ouverture de la salle de classe…</p>;

  const upcoming = data.sessions.filter((s) => sessionState(s.startsAt, s.durationMin) !== "TERMINEE");
  const pendingWork = data.assignments.filter((a) => !a.mySubmission).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-600 hover:text-navy-900">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Mes formations
          </button>
          <h2 className="mt-2 font-display text-[24px] font-extrabold text-navy-900">{data.course.title}</h2>
          <p className="text-[14px] text-ink-600">Formateur : {data.course.instructorName}</p>
        </div>
        <div className="w-full max-w-xs">
          <div className="flex justify-between text-[13px] text-ink-600">
            <span>Progression</span>
            <span className="font-bold text-navy-900">{data.progressPercent} %</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-200" role="progressbar" aria-valuenow={data.progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Progression de la formation">
            <div className={`h-full rounded-full ${data.progressPercent >= 100 ? "bg-success-500" : "bg-gold-500"}`} style={{ width: `${data.progressPercent}%` }} />
          </div>
          {data.certificateId && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-success-500">
              <Award className="h-4 w-4" aria-hidden="true" /> Certificat {data.certificateId} délivré
            </p>
          )}
        </div>
      </div>

      <Tabs
        items={[
          { id: "course", label: <span className="inline-flex items-center gap-1.5"><BookOpen className="h-4 w-4" /> Cours</span> },
          { id: "sessions", label: <span className="inline-flex items-center gap-1.5"><Video className="h-4 w-4" /> Séances en direct{upcoming.length ? ` (${upcoming.length})` : ""}</span> },
          { id: "work", label: <span className="inline-flex items-center gap-1.5"><ClipboardList className="h-4 w-4" /> Devoirs & quiz{pendingWork ? ` (${pendingWork})` : ""}</span> },
        ]}
        value={tab}
        onChange={(v) => setTab(v as typeof tab)}
      />

      {tab === "course" &&
        (lessons.length === 0 ? (
          <EmptyState icon={<BookOpen className="h-5 w-5" />} title="Le programme arrive bientôt" text="Votre formateur prépare les leçons de cette formation." />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
            <nav aria-label="Programme de la formation" className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              {data.modules.map((m, mi) => (
                <div key={m.id}>
                  <p className="mb-1.5 text-[12px] font-bold uppercase tracking-wide text-ink-500">
                    Module {mi + 1} · {m.title}
                  </p>
                  <ul className="space-y-1">
                    {m.lessons.map((l) => {
                      const active = current?.id === l.id;
                      return (
                        <li key={l.id}>
                          <button
                            type="button"
                            onClick={() => setLessonId(l.id)}
                            aria-current={active ? "true" : undefined}
                            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors ${active ? "bg-navy-900 font-semibold text-on-strong" : "text-navy-900 hover:bg-ink-100"}`}
                          >
                            {done(l.id) ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success-500" aria-label="Terminée" /> : <Circle className="h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />}
                            <span className="min-w-0 flex-1 truncate">{l.title}</span>
                            {l.durationMin ? <span className={`text-[11.5px] ${active ? "text-gold-300" : "text-ink-500"}`}>{l.durationMin} min</span> : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
            {current && (
              <Card className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <PlayCircle className="h-5 w-5 text-gold-700" aria-hidden="true" />
                  <h3 className="min-w-0 flex-1 text-[18px] font-extrabold text-navy-900">{current.title}</h3>
                  {done(current.id) && <Badge tone="success">Terminée</Badge>}
                </div>
                <LessonView lesson={current} />
                <div className="flex flex-wrap justify-end gap-2 border-t border-ink-100 pt-4">
                  {!done(current.id) && (
                    <Button variant="secondary" loading={marking} icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => void markDone()}>
                      Marquer comme terminée
                    </Button>
                  )}
                  {next && (
                    <Button variant="outline" icon={<ChevronRight className="h-4 w-4" />} onClick={() => setLessonId(next.id)}>
                      Leçon suivante
                    </Button>
                  )}
                </div>
              </Card>
            )}
          </div>
        ))}

      {tab === "sessions" && (
        <Card>
          <CardHeader title="Séances en direct" />
          {data.sessions.length === 0 ? (
            <EmptyState icon={<Video className="h-5 w-5" />} title="Aucune séance programmée" text="Votre formateur annoncera ici les prochaines visioconférences." />
          ) : (
            <ul className="divide-y divide-ink-100">
              {data.sessions.map((s) => {
                const state = sessionState(s.startsAt, s.durationMin);
                const st = SESSION_LABEL[state];
                const joinable = state === "OUVERTE" || state === "EN_COURS";
                return (
                  <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
                      <Video className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 font-semibold text-navy-900">
                        {s.title} <Badge tone={st.tone}>{st.text}</Badge>
                      </span>
                      <span className="block text-[12.5px] text-ink-600">
                        {fmtDateTime(s.startsAt)} · {s.durationMin} min · {meetingProvider(s.link)}
                      </span>
                      {s.notes && <span className="mt-1 block text-[13px] text-ink-700">{s.notes}</span>}
                    </span>
                    {state !== "TERMINEE" &&
                      (joinable ? (
                        <a href={s.link} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-gold-500 px-4 text-[14px] font-bold text-navy-950 hover:bg-gold-400">
                          Rejoindre <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-[12.5px] text-ink-500">Bouton actif 15 min avant le début</span>
                      ))}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      {tab === "work" && (
        <Card>
          <CardHeader title="Devoirs, exercices et quiz" />
          {data.assignments.length === 0 ? (
            <EmptyState icon={<ClipboardList className="h-5 w-5" />} title="Aucun travail pour le moment" text="Les devoirs et quiz de votre formateur apparaîtront ici." />
          ) : (
            <ul className="divide-y divide-ink-100">
              {data.assignments.map((a) => {
                const s = a.mySubmission;
                return (
                  <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 font-semibold text-navy-900">
                        {a.title} <Badge tone={a.kind === "QUIZ" ? "info" : "gold"}>{ASSIGNMENT_KIND_LABELS[a.kind]}</Badge>
                        {s?.status === "CORRIGE" ? <Badge tone="success">{s.score} / {s.maxScore}</Badge> : s ? <Badge tone="neutral">Rendu, en correction</Badge> : null}
                      </span>
                      <span className="block text-[12.5px] text-ink-600">{a.dueAt ? `À rendre avant le ${fmtDateTime(a.dueAt)}` : "Sans date limite"}</span>
                    </span>
                    <Button size="sm" variant={s ? "outline" : "secondary"} onClick={() => setWorking(a)}>
                      {!s ? (a.kind === "QUIZ" ? "Passer le quiz" : "Rendre") : s.status === "CORRIGE" ? "Voir la correction" : a.kind === "QUIZ" ? "Voir" : "Modifier mon rendu"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      <AssignmentDialog
        a={working}
        passingPercent={data.passingPercent}
        onClose={() => setWorking(null)}
        onDone={() => {
          void load().then(() => setWorking(null));
        }}
      />
    </div>
  );
};
