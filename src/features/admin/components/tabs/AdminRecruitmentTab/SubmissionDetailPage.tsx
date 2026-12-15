/**
 * Fiche complète d'une candidature : fiche relue au serveur (recrutementApi.submission) et décision de l'équipe
 * (statut permis par cvLifecycle + note interne, cvDecisionSchema) si le rôle a contenu.talents:modifier.
 */
import React, { useEffect, useState } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { CV_STATUS_LABELS, cvLifecycle, type CvStatus } from "@/domains/contenu";
import { recrutementApi } from "@/services/api/endpoints/recrutement";
import { cvDecisionSchema, type CvSubmissionDTO } from "@/services/api/contract/domains/recrutement";
import { Button, Notice, Select, Textarea } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { SubmissionDetails } from "./SubmissionDetails";
import { candidatureMessage } from "@/services/notifications";
import { WhatsAppNotifyButton } from "@/shared/components/WhatsAppNotifyButton";
import { SubmissionActions } from "./SubmissionActions";

interface Props {
  id: string;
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

export const SubmissionDetailPage: React.FC<Props> = ({ id, canDecide, canDelete, onClose, onDecided, onDeleted }) => {
  const [cv, setCv] = useState<CvSubmissionDTO | null>(null);
  const [cvLink, setCvLink] = useState<string | undefined>();
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<CvStatus>("EN_ETUDE");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const { errors, submit, setServerErrors } = useValidatedForm(cvDecisionSchema);

  const show = (row: CvSubmissionDTO) => {
    setCv(row);
    setStatus(row.status === "NOUVELLE" ? "EN_ETUDE" : row.status);
    setNote(row.internalNote ?? "");
  };

  useEffect(() => {
    let alive = true;
    setCv(null);
    setCvLink(undefined);
    setLoadError(null);
    setResult(null);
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
    <section className="space-y-5">
      <Button variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} onClick={onClose}>
        Retour aux candidatures
      </Button>

      {loadError && <Notice tone="error">{loadError}</Notice>}
      {!cv && !loadError && (
        <div className="rounded-3xl border border-ink-100 bg-white p-8 text-center text-sm text-ink-600 shadow-card">
          Chargement du dossier…
        </div>
      )}
      {cv && (
        <>
          <SubmissionDetails cv={cv} cvLink={cvLink} />
          <section className="rounded-3xl border border-ink-100 bg-white p-5 shadow-card sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gold-50 text-gold-700">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-navy-900">Décision de l’équipe</h3>
                  <p className="text-xs text-ink-500">Suivi et retour sur la candidature</p>
                </div>
              </div>
              {canDecide && (
                <span className="rounded-full bg-ink-50 px-3 py-1 text-[11px] font-semibold text-ink-600">
                  Espace privé
                </span>
              )}
            </div>

            {canDecide ? (
              <div className="grid gap-4 lg:grid-cols-[minmax(220px,0.7fr)_minmax(0,1.3fr)]">
                <Select
                  label="Statut"
                  name="status"
                  value={status}
                  disabled={busy}
                  error={errors.status}
                  options={choices(cv.status)}
                  onChange={(e) => setStatus(e.target.value as CvStatus)}
                />
                <Textarea
                  label="Note interne"
                  name="internalNote"
                  rows={4}
                  maxLength={2000}
                  disabled={busy}
                  error={errors.internalNote}
                  hint="Visible uniquement par l’équipe."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            ) : (
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-navy-900">Statut</dt>
                  <dd className="mt-1 text-ink-700">{CV_STATUS_LABELS[cv.status] ?? cv.status}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-navy-900">Note interne</dt>
                  <dd className="mt-1 whitespace-pre-line text-ink-700">{note || "—"}</dd>
                </div>
              </dl>
            )}

            {result && (
              <div className="mt-4">
                <Notice tone={result.tone}>{result.text}</Notice>
              </div>
            )}
            <div className="mt-5">
              <WhatsAppNotifyButton
                phone={cv.phone}
                message={candidatureMessage(cv.fullName, cv.status, cv.offerTitle)}
              />
            </div>
            <div className="mt-5 border-t border-ink-100 pt-4">
              <SubmissionActions
                cv={cv}
                busy={busy}
                canDecide={canDecide}
                canDelete={canDelete}
                onSave={() => void save()}
                onDeleted={onDeleted}
                onError={(message) => setResult({ tone: "error", text: message })}
              />
            </div>
          </section>
        </>
      )}
    </section>
  );
};
