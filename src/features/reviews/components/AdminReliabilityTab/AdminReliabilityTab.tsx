/**
 * Administration : indice de fiabilité de chaque professionnel noté (prestataires, vendeurs, formateurs),
 * lecture des avis, masquage d'un avis abusif et suspension / réactivation du compte (après confirmation).
 * La décision reste humaine : l'indice et le conseil ne font qu'orienter.
 */
import React, { useCallback, useEffect, useState } from "react";
import { allowIf, useRights } from "@/shared/shell";
import { AlertTriangle, Ban, MessageSquareQuote, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { Button, Card, CardHeader, DataTable, Notice, StatCard } from "@/shared/ui";
import type { ReliabilityRowDTO, ReviewDTO } from "@/services/api/contract/domains/reviews";
import { reviewsApi } from "@/services/api/endpoints/reviews";
import { adminApi } from "@/services/api/endpoints/admin";
import { AccountStatusDialog } from "./AccountStatusDialog";
import { reliabilityColumns as columns } from "./columns";
import { ReviewsDialog } from "./ReviewsDialog";

export const AdminReliabilityTab: React.FC = () => {
  const [rows, setRows] = useState<ReliabilityRowDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [open, setOpen] = useState<ReliabilityRowDTO | null>(null);
  const [list, setList] = useState<ReviewDTO[]>([]);
  const [confirm, setConfirm] = useState<ReliabilityRowDTO | null>(null);
  const [busy, setBusy] = useState(false);
  const can = useRights({
    readIndex: ["avis.fiabilite", "lire"],
    readReviews: ["avis.avis", "lire"],
    moderate: ["avis.avis", "valider"],
    // Suspension / réactivation : route des comptes (PUT /api/admin/users/:phone/status)
    accountStatus: ["identite.comptes", "modifier"],
  });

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
    if (can.readIndex) void load();
  }, [load, can.readIndex]);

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

      {!can.readIndex && (
        <Notice tone="info">Votre rôle ne donne pas accès à l'indice de fiabilité des professionnels.</Notice>
      )}
      {can.readIndex && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={<Users className="h-5 w-5" />}
              value={rows.length}
              label="Professionnels notés"
              tone="navy"
            />
            <StatCard
              icon={<ShieldCheck className="h-5 w-5" />}
              value={count("FIABLE")}
              label="Fiables"
              tone="success"
            />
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
            <DataTable<ReliabilityRowDTO>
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
                allowIf(can.readReviews, {
                  label: "Voir les avis",
                  icon: <MessageSquareQuote className="h-4 w-4" />,
                  onClick: (r) => void openReviews(r),
                }),
                allowIf(can.accountStatus, {
                  label: (r) => (r.accountStatus === "SUSPENDED" ? "Réactiver le compte" : "Suspendre le compte"),
                  icon: <Ban className="h-4 w-4" />,
                  tone: "danger",
                  hidden: (r) => !r.hasAccount,
                  onClick: (r) => setConfirm(r),
                }),
              ]}
              empty={{
                icon: <MessageSquareQuote className="h-5 w-5" />,
                title: "Aucun avis pour le moment",
                text: "Les avis des clients apparaîtront ici après les premières prestations.",
              }}
            />
          </Card>
        </>
      )}

      {/* Avis d'un professionnel */}
      <ReviewsDialog
        open={open}
        onClose={() => setOpen(null)}
        list={list}
        toggleReview={toggleReview}
        canModerate={can.moderate}
      />

      {/* Confirmation suspension / réactivation */}
      <AccountStatusDialog
        confirm={confirm}
        onClose={() => setConfirm(null)}
        busy={busy}
        toggleAccount={toggleAccount}
      />
    </div>
  );
};
