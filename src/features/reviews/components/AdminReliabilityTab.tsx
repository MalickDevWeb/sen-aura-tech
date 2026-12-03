/**
 * Administration : indice de fiabilité de chaque professionnel noté (prestataires, vendeurs, formateurs),
 * lecture des avis, masquage d'un avis abusif et suspension / réactivation du compte (après confirmation).
 * La décision reste humaine : l'indice et le conseil ne font qu'orienter.
 */
import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Ban,
  Eye,
  EyeOff,
  MessageSquareQuote,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DataTable,
  Dialog,
  Notice,
  StatCard,
  type DataTableColumn,
} from "@/shared/ui";
import { RELIABILITY_ADVICE, RELIABILITY_LABELS, REVIEW_SUBJECT_LABELS, REVIEW_TARGET_LABELS } from "@/domains/avis";
import type { ReliabilityRowDTO, ReviewDTO } from "@/services/api/contract/domains/reviews";
import { reviewsApi } from "@/services/api/endpoints/reviews";
import { adminApi } from "@/services/api/endpoints/admin";
import { StarRating } from "./Stars";
import { LEVEL_TONE } from "./ReceivedReviewsPanel";

export const AdminReliabilityTab: React.FC = () => {
  const [rows, setRows] = useState<ReliabilityRowDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [open, setOpen] = useState<ReliabilityRowDTO | null>(null);
  const [list, setList] = useState<ReviewDTO[]>([]);
  const [confirm, setConfirm] = useState<ReliabilityRowDTO | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await reviewsApi.reliability();
    if (res.ok) {
      setRows(res.data?.rows || []);
      setError("");
    } else setError(res.error || "Indice de fiabilité indisponible.");
    setLoading(false);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const openReviews = async (row: ReliabilityRowDTO) => {
    setOpen(row);
    setList([]);
    const res = await reviewsApi.adminList(row.userId);
    if (res.ok) setList(res.data?.reviews || []);
  };

  const toggleReview = async (r: ReviewDTO) => {
    const next = r.status === "PUBLIE" ? "MASQUE" : "PUBLIE";
    const res = await reviewsApi.setStatus(r.id, next);
    if (!res.ok) {
      setNotice({ tone: "error", text: res.error || "Modification impossible." });
      return;
    }
    setList((l) => l.map((x) => (x.id === r.id ? { ...x, status: next } : x)));
    setNotice({
      tone: "success",
      text: next === "MASQUE" ? "Avis masqué : il ne compte plus dans la note." : "Avis de nouveau publié.",
    });
    void load();
  };

  const toggleAccount = async (row: ReliabilityRowDTO) => {
    setBusy(true);
    const next = row.accountStatus === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    const res = await adminApi.setUserStatus(row.phone, next);
    setBusy(false);
    setConfirm(null);
    if (!res.ok) {
      setNotice({ tone: "error", text: res.error || "Le statut du compte n'a pas pu être modifié." });
      return;
    }
    setNotice({
      tone: "success",
      text:
        next === "SUSPENDED"
          ? `Compte de ${row.name} suspendu : il ne peut plus se connecter.`
          : `Compte de ${row.name} réactivé.`,
    });
    void load();
  };

  const count = (level: ReliabilityRowDTO["level"]) => rows.filter((r) => r.level === level).length;

  const columns: DataTableColumn<ReliabilityRowDTO>[] = [
    {
      key: "who",
      header: "Professionnel",
      primary: true,
      render: (r) => (
        <span className="block min-w-0 max-w-[15rem]">
          <span className="block truncate font-semibold text-navy-900">{r.name}</span>
          <span className="block truncate text-[12.5px] text-ink-600">
            {r.roles.map((x) => REVIEW_TARGET_LABELS[x]).join(" · ")}
          </span>
        </span>
      ),
    },
    {
      key: "rating",
      header: "Note",
      render: (r) => (
        <span className="block whitespace-nowrap">
          <StarRating value={r.average} size={14} />
          <span className="block text-[12.5px] text-ink-600">
            {r.average.toLocaleString("fr-FR")} / 5 · {r.count} avis
            {r.lowCount ? ` · ${r.lowCount} négatif${r.lowCount > 1 ? "s" : ""}` : ""}
          </span>
        </span>
      ),
    },
    {
      key: "level",
      header: "Fiabilité",
      aside: true,
      render: (r) => (
        <span className="flex max-w-[16rem] flex-col items-start gap-1">
          <Badge tone={LEVEL_TONE[r.level]}>{RELIABILITY_LABELS[r.level]}</Badge>
          <span className="text-[12px] leading-snug text-ink-600">{RELIABILITY_ADVICE[r.level]}</span>
        </span>
      ),
    },
    {
      key: "account",
      header: "Compte",
      render: (r) =>
        !r.hasAccount ? (
          <span className="text-[12.5px] text-ink-500">Fiche sans compte</span>
        ) : (
          <Badge tone={r.accountStatus === "SUSPENDED" ? "danger" : "success"}>
            {r.accountStatus === "SUSPENDED" ? "Suspendu" : "Actif"}
          </Badge>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-[24px] font-extrabold text-navy-900">Avis & fiabilité</h2>
        <p className="mt-1 text-[14px] text-ink-600">
          Les notes des clients pour chaque prestataire, vendeur et formateur. Lisez les avis avant toute décision ; la
          suspension empêche la connexion au compte.
        </p>
      </div>

      {notice && (
        <Notice tone={notice.tone} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Users className="h-5 w-5" />} value={rows.length} label="Professionnels notés" tone="navy" />
        <StatCard icon={<ShieldCheck className="h-5 w-5" />} value={count("FIABLE")} label="Fiables" tone="success" />
        <StatCard
          icon={<AlertTriangle className="h-5 w-5" />}
          value={count("A_SURVEILLER")}
          label="À surveiller"
          tone="gold"
        />
        <StatCard icon={<Ban className="h-5 w-5" />} value={count("RISQUE")} label="Risque élevé" tone="info" />
      </div>

      <Card>
        <CardHeader
          title="Indice de fiabilité"
          action={
            <Button
              size="sm"
              variant="ghost"
              icon={<RefreshCw className="h-4 w-4" />}
              loading={loading}
              onClick={() => void load()}
            >
              Actualiser
            </Button>
          }
        />
        {error && (
          <Notice tone="error" className="mb-4">
            {error}
          </Notice>
        )}
        <DataTable
          frame="inset"
          label="Fiabilité des professionnels"
          rows={rows}
          rowKey={(r) => r.userId}
          loading={loading && !rows.length}
          columns={columns}
          highlight={(r) => r.level === "RISQUE"}
          searchText={(r) => `${r.name} ${r.phone}`}
          searchPlaceholder="Nom ou téléphone…"
          filters={[
            { id: "ALL", label: "Tous" },
            { id: "RISQUE", label: "Risque élevé", match: (r) => r.level === "RISQUE" },
            { id: "A_SURVEILLER", label: "À surveiller", match: (r) => r.level === "A_SURVEILLER" },
            { id: "FIABLE", label: "Fiables", match: (r) => r.level === "FIABLE" },
          ]}
          actions={[
            {
              label: "Voir les avis",
              icon: <MessageSquareQuote className="h-4 w-4" />,
              onClick: (r) => void openReviews(r),
            },
            {
              label: (r) => (r.accountStatus === "SUSPENDED" ? "Réactiver le compte" : "Suspendre le compte"),
              icon: <Ban className="h-4 w-4" />,
              tone: "danger",
              hidden: (r) => !r.hasAccount,
              onClick: (r) => setConfirm(r),
            },
          ]}
          empty={{
            icon: <MessageSquareQuote className="h-5 w-5" />,
            title: "Aucun avis pour le moment",
            text: "Les avis des clients apparaîtront ici après les premières prestations.",
          }}
        />
      </Card>

      {/* Avis d'un professionnel */}
      <Dialog
        open={!!open}
        onClose={() => setOpen(null)}
        size="lg"
        title={open ? `Avis sur ${open.name}` : ""}
        description={
          open ? `${open.count} avis publiés · moyenne ${open.average.toLocaleString("fr-FR")} / 5` : undefined
        }
      >
        {list.length === 0 ? (
          <p className="text-[14px] text-ink-500">Chargement…</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {list.map((r) => (
              <li key={r.id} className={`py-3 ${r.status === "MASQUE" ? "opacity-60" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-navy-900">
                    {r.authorName}{" "}
                    <span className="font-normal text-ink-600">
                      · {REVIEW_SUBJECT_LABELS[r.subjectType]} : {r.subjectLabel}
                    </span>
                  </p>
                  <span className="flex items-center gap-2">
                    <StarRating value={r.rating} size={14} />
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={r.status === "PUBLIE" ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      onClick={() => void toggleReview(r)}
                    >
                      {r.status === "PUBLIE" ? "Masquer" : "Republier"}
                    </Button>
                  </span>
                </div>
                {r.comment && <p className="mt-1 text-[14px] text-ink-700">« {r.comment} »</p>}
                <p className="mt-1 text-[12px] text-ink-500">
                  {new Date(r.createdAt).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                  {r.status === "MASQUE" ? " · masqué (ne compte plus)" : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Dialog>

      {/* Confirmation suspension / réactivation */}
      <Dialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        size="sm"
        title={
          confirm?.accountStatus === "SUSPENDED"
            ? `Réactiver le compte de ${confirm?.name} ?`
            : `Suspendre le compte de ${confirm?.name} ?`
        }
        description={
          confirm?.accountStatus === "SUSPENDED"
            ? "La personne pourra de nouveau se connecter et recevoir des demandes."
            : "La personne ne pourra plus se connecter ni recevoir de demandes jusqu'à sa réactivation. Ses données sont conservées."
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Annuler
            </Button>
            <Button
              variant={confirm?.accountStatus === "SUSPENDED" ? "secondary" : "danger"}
              loading={busy}
              icon={
                confirm?.accountStatus === "SUSPENDED" ? <RotateCcw className="h-4 w-4" /> : <Ban className="h-4 w-4" />
              }
              onClick={() => confirm && void toggleAccount(confirm)}
            >
              {confirm?.accountStatus === "SUSPENDED" ? "Réactiver" : "Suspendre"}
            </Button>
          </>
        }
      >
        {confirm && (
          <p className="text-[14px] text-ink-700">
            Fiabilité : <strong>{RELIABILITY_LABELS[confirm.level]}</strong> — {confirm.average.toLocaleString("fr-FR")}{" "}
            / 5 sur {confirm.count} avis.
          </p>
        )}
      </Dialog>
    </div>
  );
};
