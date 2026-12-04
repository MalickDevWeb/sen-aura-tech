import React, { useMemo, useRef, useState } from "react";
import { useCan } from "@/shared/shell";
import { Ban, Download, FileDown, RotateCcw, Users } from "lucide-react";
import { Badge, Button, Card, Chips, EmptyState, SearchBar } from "@/shared/ui";
import type { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { ambassadorLink } from "@/services/api/endpoints/ambassadors";
import { AmbassadorQr, downloadAmbassadorQrPdf, downloadAmbassadorQrPng } from "../../../components/AmbassadorQr";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import { CopyLinkButton } from "../../../portal/components/CopyLinkButton";
import { formatDate } from "@/shared/utils/format";

interface AdminAmbassadorsTabProps {
  applications: AmbassadorApplicationDTO[];
  isLoading: boolean;
  onSuspend: (app: AmbassadorApplicationDTO) => void;
  onReactivate: (app: AmbassadorApplicationDTO) => void;
  notify: (tone: "success" | "error", text: string) => void;
}

type Filter = "VALIDE" | "SUSPENDU" | "ALL";

/** Carte d'un ambassadeur : matricule, QR code personnel (aperçu + téléchargement PNG/PDF), lien, suspension. */
const AmbassadorRow: React.FC<
  { app: AmbassadorApplicationDTO } & Omit<AdminAmbassadorsTabProps, "applications" | "isLoading">
> = ({ app, onSuspend, onReactivate, notify }) => {
  const qrRef = useRef<HTMLCanvasElement>(null);
  const code = app.ambassadorCode!;
  const link = ambassadorLink(code);
  const input = () => ({ canvas: qrRef.current, matricule: code, fullName: app.fullName, link });
  const validatedAt = app.validatedAt;
  const canDecide = useCan("ambassadeurs.candidatures", "valider");

  return (
    <Card as="li" className="flex flex-col gap-4 sm:flex-row">
      <div className="mx-auto w-32 shrink-0 sm:mx-0">
        <div className={`rounded-xl border border-ink-100 bg-white p-2 ${app.status !== "VALIDE" ? "opacity-40" : ""}`}>
          <AmbassadorQr ref={qrRef} value={link} size={512} title={`QR code de ${app.fullName} (${code})`} />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[15.5px] font-bold text-navy-900">{app.fullName}</p>
            <p className="truncate text-[13px] text-ink-600">
              {app.city || "—"} · {app.tier || "—"} · {app.commissionRatePercent ?? "—"} %
            </p>
          </div>
          <AmbassadorStatusBadge status={app.status} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge tone="navy">{code}</Badge>
          {validatedAt && <span className="text-[12px] text-ink-500">Depuis le {formatDate(validatedAt)}</span>}
        </div>
        <p className="mt-2 break-all text-[12px] text-ink-500">{link}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={<Download className="h-4 w-4" />}
            onClick={() =>
              downloadAmbassadorQrPng(input())
                ? notify("success", `QR code de ${code} téléchargé (PNG).`)
                : notify("error", "Le téléchargement du QR code a échoué.")
            }
          >
            PNG
          </Button>
          <Button
            size="sm"
            variant="outline"
            icon={<FileDown className="h-4 w-4" />}
            onClick={async () =>
              (await downloadAmbassadorQrPdf(input()))
                ? notify("success", `QR code de ${code} téléchargé (PDF).`)
                : notify("error", "Le téléchargement du QR code a échoué.")
            }
          >
            PDF
          </Button>
          <CopyLinkButton value={link} label="Lien" variant="ghost" size="sm" />
          {canDecide &&
            (app.status === "VALIDE" ? (
              <Button size="sm" variant="ghost" icon={<Ban className="h-4 w-4" />} onClick={() => onSuspend(app)}>
                Suspendre
              </Button>
            ) : (
              <Button
                size="sm"
                variant="soft"
                icon={<RotateCcw className="h-4 w-4" />}
                onClick={() => onReactivate(app)}
              >
                Réactiver
              </Button>
            ))}
        </div>
      </div>
    </Card>
  );
};

/** Ambassadeurs du réseau (validés et suspendus) avec leur matricule et leur QR code personnel. */
export const AdminAmbassadorsTab: React.FC<AdminAmbassadorsTabProps> = ({ applications, isLoading, ...actions }) => {
  const [filter, setFilter] = useState<Filter>("VALIDE");
  const [query, setQuery] = useState("");
  const all = applications.filter((a) => (a.status === "VALIDE" || a.status === "SUSPENDU") && a.ambassadorCode);
  const count = (f: Filter) => (f === "ALL" ? all.length : all.filter((a) => a.status === f).length);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((a) => filter === "ALL" || a.status === filter)
      .filter((a) => !q || [a.fullName, a.city, a.ambassadorCode, a.phone].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => (a.ambassadorCode || "").localeCompare(b.ambassadorCode || ""));
  }, [all, filter, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Chips<Filter>
          items={[
            { id: "VALIDE", label: `Actifs (${count("VALIDE")})` },
            { id: "SUSPENDU", label: `Suspendus (${count("SUSPENDU")})` },
            { id: "ALL", label: `Tous (${count("ALL")})` },
          ]}
          value={filter}
          onChange={setFilter}
        />
        <SearchBar value={query} onChange={setQuery} placeholder="Nom, ville, matricule…" className="lg:w-80" />
      </div>
      {rows.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title={isLoading ? "Chargement des ambassadeurs…" : "Aucun ambassadeur"}
          text={isLoading ? undefined : "Validez une candidature pour créer un matricule et son QR code."}
        />
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {rows.map((app) => (
            <AmbassadorRow key={app.id} app={app} {...actions} />
          ))}
        </ul>
      )}
    </div>
  );
};
