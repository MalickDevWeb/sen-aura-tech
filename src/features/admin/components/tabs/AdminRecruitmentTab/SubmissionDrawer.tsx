/**
 * Panneau de détail d'une candidature : fiche relue au serveur (recrutementApi.submission) et décision de l'équipe
 * (statut permis par cvLifecycle + note interne, cvDecisionSchema) si le rôle a contenu.talents:modifier.
 */
import React, { useEffect, useState } from "react";
import { BriefcaseBusiness, ShieldCheck, UserRound } from "lucide-react";
import { CV_STATUS_LABELS, cvLifecycle, type CvStatus } from "@/domains/contenu";
import { recrutementApi } from "@/services/api/endpoints/recrutement";
import { cvDecisionSchema, type CvSubmissionDTO } from "@/services/api/contract/domains/recrutement";
import { Button, Drawer, Notice, Select, Textarea } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { SubmissionDetails } from "./SubmissionDetails";
import { candidatureMessage } from "@/services/notifications";
import { WhatsAppNotifyButton } from "@/shared/components/WhatsAppNotifyButton";
import { SubmissionActions } from "./SubmissionActions";

interface Props {
  id: string | null;
  canDecide: boolean;
  canDelete: boolean;
  onClose: () => void;
  onDecided: (cv: CvSubmissionDTO) => void;
  onDeleted: (id: string) => void;
}

/** Statuts proposés : le statut courant (sauf NOUVELLE, qui n'est jamais une décision) et ceux que le cycle permet. */
const choices = (current: CvStatus) =>
  [current, ...cvLifecycle.next(current)]
    .filter((s) => s !== "NOUVELLE")
    .map((s) => ({ value: s, label: CV_STATUS_LABELS[s] }));

export const SubmissionDrawer: React.FC<Props> = ({ id, canDecide, canDelete, onClose, onDecided, onDeleted }) => {
  const [cv, setCv] = useState<CvSubmissionDTO | null>(null);
  const [cvLink, setCvLink] = useState<string | undefined>();
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<CvStatus>("EN_ETUDE");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const { errors, submit, setServerErrors } = useValidatedForm(cvDecisionSchema);
  const initials = cv?.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const show = (row: CvSubmissionDTO) => {
    setCv(row);
    setStatus(row.status === "NOUVELLE" ? "EN_ETUDE" : row.status);
    setNote(row.internalNote ?? "");
  };

  useEffect(() => {
    if (!id) return;
    let alive = true;
    void recrutementApi.submission(id).then((res) => {
      if (!alive) return;
      if (res.ok && res.data) {
        show(res.data.submission);
        setCvLink(res.data.cvDownloadUrl);
      } else setLoadError(res.error || "Candidature indisponible.");
    });
    return () => {
      alive = false;
      setCv(null);
      setCvLink(undefined);
      setLoadError(null);
      setResult(null);
    };
  }, [id]);

  const save = () =>
    submit({ status, internalNote: note }, async (data) => {
      if (!cv) return;
      setBusy(true);
      setResult(null);
      const res = await recrutementApi.decide(cv.id, data);
      setBusy(false);
      if (!res.ok || !res.data) {
        setServerErrors(res.data?.fieldErrors);
        return setResult({ tone: "error", text: res.error || "Décision non enregistrée." });
      }
      show(res.data.submission);
      onDecided(res.data.submission);
      setResult({ tone: "success", text: `Candidature passée au statut « ${CV_STATUS_LABELS[data.status]} ».` });
    });

  return (
    <>
      <Drawer
        open={!!id}
        onClose={onClose}
        size="xl"
        title={
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-sm font-extrabold text-gold-400">
              {initials || <UserRound className="h-5 w-5" />}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[17px] font-extrabold text-navy-900">
                {cv?.fullName ?? "Dossier de candidature"}
              </span>
              <span className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-ink-500">
                <BriefcaseBusiness className="h-3.5 w-3.5" aria-hidden="true" />
                {cv ? `Candidature · ${cv.id}` : "Chargement du dossier"}
              </span>
            </span>
          </div>
        }
        footer={
          cv ? (
            <SubmissionActions
              cv={cv}
              busy={busy}
              canDecide={canDecide}
              canDelete={canDelete}
              onSave={() => void save()}
              onDeleted={onDeleted}
              onError={(message) => setResult({ tone: "error", text: message })}
            />
          ) : undefined
        }
      >
        {loadError && <Notice tone="error">{loadError}</Notice>}
        {!cv && !loadError && <p className="text-[14px] text-ink-600">Chargement…</p>}
        {cv && (
          <div className="space-y-6">
            <SubmissionDetails cv={cv} cvLink={cvLink} />
            <section className="rounded-3xl border border-ink-100 bg-ink-50/60 p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                    <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-[15px] font-bold text-navy-900">Décision de l’équipe</h3>
                    <p className="text-xs text-ink-500">Suivi et retour sur la candidature</p>
                  </div>
                </div>
                {canDecide && (
                  <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-ink-600 ring-1 ring-ink-100">
                    Espace privé
                  </span>
                )}
              </div>
              {canDecide ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  <Select
                    label="Statut"
                    name="status"
                    value={status}
                    disabled={busy}
                    error={errors.status}
                    options={choices(cv.status)}
                    onChange={(e) => setStatus(e.target.value as CvStatus)}
                  />
                  <div>
                    <Textarea
                      label="Note interne"
                      name="internalNote"
                      rows={5}
                      maxLength={2000}
                      disabled={busy}
                      error={errors.internalNote}
                      hint="Visible uniquement par l’équipe."
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>
                </div>
              ) : (
                // Lecture seule : le rôle consulte les candidatures sans décider (contenu.talents : modifier absent).
                <dl className="space-y-2 text-[14px]">
                  <div>
                    <dt className="font-semibold text-navy-900">Statut</dt>
                    <dd className="text-ink-700">{CV_STATUS_LABELS[cv.status] ?? cv.status}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-navy-900">Note interne</dt>
                    <dd className="whitespace-pre-line text-ink-700">{note || "—"}</dd>
                  </div>
                </dl>
              )}
              {result && <Notice tone={result.tone}>{result.text}</Notice>}
              <div className="mt-5">
                <WhatsAppNotifyButton
                  phone={cv.phone}
                  message={candidatureMessage(cv.fullName, cv.status, cv.offerTitle)}
                />
              </div>
            </section>
          </div>
        )}
      </Drawer>
    </>
  );
};
