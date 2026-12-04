/** Formateur : séances en direct (Google Meet, Zoom, Jitsi, Teams) visibles par les apprenants inscrits. */
import React, { useState } from "react";
import { CalendarPlus, ExternalLink, Trash2, Video } from "lucide-react";
import { Badge, Button, Card, CardHeader, EmptyState, Input, Notice, Textarea, type BadgeTone } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { meetingProvider, sessionState, type SessionState } from "@/domains/academy";
import { sessionCreateSchema, type LiveSessionDTO } from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { fmtDateTime, fromLocalInput } from "../utils";

export const SESSION_LABEL: Record<SessionState, { text: string; tone: BadgeTone }> = {
  A_VENIR: { text: "À venir", tone: "info" },
  OUVERTE: { text: "Salle ouverte", tone: "gold" },
  EN_COURS: { text: "En cours", tone: "success" },
  TERMINEE: { text: "Terminée", tone: "neutral" },
};

export const SessionsPanel: React.FC<{
  courseId: string;
  sessions: LiveSessionDTO[];
  onChange: (s: LiveSessionDTO[]) => void;
  /** Formation archivée : plus de nouvelle séance (409 au premier essai refusé). */
  readOnly?: boolean;
  onArchived?: () => void;
}> = ({ courseId, sessions, onChange, readOnly, onArchived }) => {
  const [form, setForm] = useState({ title: "", startsAt: "", durationMin: "60", link: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(sessionCreateSchema);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    clearError(k);
  };

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    void submit(
      { ...form, startsAt: fromLocalInput(form.startsAt) ?? "", notes: form.notes || undefined },
      async (data) => {
        setSaving(true);
        const res = await classroomApi.createSession(courseId, data);
        setSaving(false);
        if (!res.ok || !res.data) {
          setServerErrors(res.data?.fieldErrors);
          setNotice({ tone: "error", text: res.error || "Séance non créée." });
          if (res.status === 409) onArchived?.();
          return;
        }
        onChange([...sessions, res.data.session].sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
        setForm({ title: "", startsAt: "", durationMin: "60", link: "", notes: "" });
        setNotice({ tone: "success", text: "Séance programmée : vos apprenants la voient dans leur salle de classe." });
      },
    );
  };

  const remove = async (s: LiveSessionDTO) => {
    const res = await classroomApi.deleteSession(s.id);
    if (res.ok) onChange(sessions.filter((x) => x.id !== s.id));
    else setNotice({ tone: "error", text: res.error || "Suppression impossible." });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <Card>
        <CardHeader title={`Séances${sessions.length ? ` (${sessions.length})` : ""}`} />
        {sessions.length === 0 ? (
          <EmptyState
            icon={<Video className="h-5 w-5" />}
            title="Aucune séance programmée"
            text="Programmez une visioconférence : vos apprenants la rejoindront en un clic depuis leur espace."
          />
        ) : (
          <ul className="divide-y divide-ink-100">
            {sessions.map((s) => {
              const st = SESSION_LABEL[sessionState(s.startsAt, s.durationMin)];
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
                  </span>
                  <a
                    href={s.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink-200 px-3 text-[13px] font-semibold text-navy-900 hover:bg-ink-100"
                  >
                    Ouvrir <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => void remove(s)}
                    title="Supprimer la séance"
                    aria-label={`Supprimer ${s.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-danger-500 hover:bg-danger-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title="Programmer une séance" />
        <form onSubmit={create} noValidate className="space-y-3">
          <Input
            label="Titre"
            name="title"
            required
            maxLength={120}
            value={form.title}
            error={errors.title}
            onChange={set("title")}
            placeholder="Ex. Questions-réponses du module 2"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Date et heure"
              name="startsAt"
              type="datetime-local"
              required
              value={form.startsAt}
              error={errors.startsAt}
              onChange={set("startsAt")}
            />
            <Input
              label="Durée (min)"
              name="durationMin"
              type="number"
              min={15}
              max={480}
              value={form.durationMin}
              error={errors.durationMin}
              onChange={set("durationMin")}
            />
          </div>
          <Input
            label="Lien de la visioconférence"
            name="link"
            required
            value={form.link}
            error={errors.link}
            onChange={set("link")}
            placeholder="https://meet.google.com/…"
            hint="Google Meet, Zoom, Jitsi Meet ou Microsoft Teams."
          />
          <Textarea
            label="Consignes (facultatif)"
            name="notes"
            rows={2}
            maxLength={600}
            value={form.notes}
            error={errors.notes}
            onChange={set("notes")}
          />
          {notice && (
            <Notice tone={notice.tone} onClose={() => setNotice(null)}>
              {notice.text}
            </Notice>
          )}
          <Button
            type="submit"
            variant="secondary"
            loading={saving}
            disabled={readOnly}
            icon={<CalendarPlus className="h-4 w-4" />}
          >
            Programmer
          </Button>
        </form>
      </Card>
    </div>
  );
};
