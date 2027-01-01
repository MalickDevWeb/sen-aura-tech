"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, Clock, Download, ExternalLink, FileText, Lock } from "lucide-react";
import { publicDocumentSharesApi, type PublicDocumentShare } from "@/services/api/endpoints/documentShares";
import { Badge, Button, Card, Container } from "@/shared/ui";

export default function SharedDocumentPage() {
  const params = useParams<{ token: string }>();
  const token = typeof params?.token === "string" ? params.token : "";

  const [share, setShare] = useState<PublicDocumentShare | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setError("Lien de partage invalide.");
      setLoading(false);
      return;
    }
    let alive = true;
    void publicDocumentSharesApi.get(token).then((res) => {
      if (!alive) return;
      setLoading(false);
      if (!res.ok || !res.data?.share) {
        setError(res.error || "Ce lien de partage est introuvable, expiré ou révoqué.");
        return;
      }
      setShare(res.data.share);
    });
    return () => {
      alive = false;
    };
  }, [token]);

  const isReadOnly = share?.permission === "READ_ONLY";
  const viewerSrc = share
    ? `${publicDocumentSharesApi.fileUrl(share.token, false)}${isReadOnly ? "#toolbar=0&navpanes=0" : ""}`
    : "";

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <Container>
        <div className="mx-auto max-w-5xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy-950 px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
                <FileText className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-gold-400">
                  SEN AURA TECH · Document partagé
                </p>
                <h1 className="text-[17px] font-bold text-on-strong">{share ? share.title : "Accès au document"}</h1>
              </div>
            </div>
            {share && (
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={isReadOnly ? "info" : "gold"}>
                  {isReadOnly ? (
                    <>
                      <Lock className="h-3 w-3" /> Lecture seule
                    </>
                  ) : (
                    "Téléchargement autorisé"
                  )}
                </Badge>
                {share.expiresAt && (
                  <Badge tone="neutral">
                    <Clock className="h-3 w-3" /> Expire le {new Date(share.expiresAt).toLocaleString("fr-FR")}
                  </Badge>
                )}
                {!isReadOnly && (
                  <a href={publicDocumentSharesApi.fileUrl(share.token, true)} download={share.fileName}>
                    <Button variant="primary" size="sm">
                      <Download className="h-4 w-4" /> Télécharger
                    </Button>
                  </a>
                )}
              </div>
            )}
          </div>

          {loading ? (
            <Card className="py-16 text-center text-[14px] text-ink-600">Vérification du lien de partage…</Card>
          ) : error ? (
            <Card className="flex flex-col items-center py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                <AlertTriangle className="h-6 w-6" />
              </span>
              <h2 className="mt-3 text-[17px] font-bold text-navy-900">Accès indisponible</h2>
              <p className="mt-1 max-w-md text-[14px] text-ink-600">{error}</p>
            </Card>
          ) : !share ? (
            <Card className="py-16 text-center text-[14px] text-ink-600">
              Le document partagé n’a pas pu être chargé.
            </Card>
          ) : (
            <>
              <Card className="p-6 text-center md:hidden">
                <FileText className="mx-auto h-10 w-10 text-navy-700" />
                <h2 className="mt-3 text-[17px] font-bold text-navy-900">Ouvrir le document</h2>
                <p className="mt-1 text-[14px] text-ink-600">
                  L’aperçu PDF intégré n’est pas pris en charge par tous les navigateurs mobiles. Ouvrez le PDF
                  directement dans un nouvel onglet.
                </p>
                <a
                  href={publicDocumentSharesApi.fileUrl(share.token)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-sm font-bold text-navy-950 hover:bg-gold-400"
                >
                  <ExternalLink className="h-4 w-4" />
                  Ouvrir le PDF
                </a>
              </Card>
              <Card className="hidden overflow-hidden p-0 md:block">
                <iframe title={share?.title || "Document"} src={viewerSrc} className="h-[78vh] w-full border-0" />
              </Card>
            </>
          )}
        </div>
      </Container>
    </div>
  );
}
