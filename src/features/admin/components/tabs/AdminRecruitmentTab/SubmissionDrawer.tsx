/**
 * Panneau de détail d'une candidature : fiche relue au serveur (recrutementApi.submission) et décision de l'équipe
 * (statut permis par cvLifecycle + note interne, cvDecisionSchema) si le rôle a contenu.talents:modifier.
 */
import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { CV_STATUS_LABELS, cvLifecycle, type CvStatus } from "@/domains/contenu";
import { recrutementApi } from "@/services/api/endpoints/recrutement";
import { cvDecisionSchema, type CvSubmissionDTO } from "@/services/api/contract/domains/recrutement";
import { Button, Drawer, Notice, Select, Textarea } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { SubmissionDetails } from "./SubmissionDetails";
import { candidatureMessage } from "@/services/notifications";
import { WhatsAppNotifyButton } from "@/shared/components/WhatsAppNotifyButton";

interface Props {
  id: string | null;
  canDecide: boolean;
  onClose: () => void;
  onDecided: (cv: CvSubmissionDTO) => void;
}

/** Statuts proposés : le statut courant (sauf NOUVELLE, qui n'est jamais une décision) et ceux que le cycle permet. */
const choices = (current: CvStatus) =>
  [current, ...cvLifecycle.next(current)]
    .filter((s) => s !== "NOUVELLE")
    .map((s) => ({ value: s, label: CV_STATUS_LABELS[s] }));

export const SubmissionDrawer: React.FC<Props> = ({ id, canDecide, onClose, onDecided }) => {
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
    <Drawer
      open={!!id}
      onClose={onClose}
      title={cv?.fullName ?? "Candidature"}
      footer={
        canDecide && cv ? (
          <Button className="w-full" icon={<Save className="h-4 w-4" />} loading={busy} onClick={() => void save()}>
            Enregistrer la décision
          </Button>
        ) : undefined
      }
    >
      {loadError && <Notice tone="error">{loadError}</Notice>}
      {!cv && !loadError && <p className="text-[14px] text-ink-600">Chargement…</p>}
      {cv && (
        <div className="space-y-6">
          <SubmissionDetails cv={cv} cvLink={cvLink} />
          <div className="space-y-4 border-t border-ink-100 pt-5">
            <p className="text-[15px] font-bold text-navy-900">Décision de l'équipe</p>
            {canDecide ? (
              <>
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
                  hint="Visible uniquement par l'équipe."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </>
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
            <WhatsAppNotifyButton
              phone={cv.phone}
              message={candidatureMessage(cv.fullName, cv.status, cv.offerTitle)}
            />
          </div>
        </div>
      )}
    </Drawer>
  );
};
