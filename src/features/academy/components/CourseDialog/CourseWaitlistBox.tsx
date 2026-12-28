import React, { useState } from "react";
import { Button } from "@/shared/ui";
import { academyCohortesApi } from "@/services/api/endpoints/academyCohortes";

export const CourseWaitlistBox: React.FC<{
  courseId: string;
  complet: boolean;
  onError: (msg: string) => void;
}> = ({ courseId, complet, onError }) => {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      onError("Veuillez saisir votre nom complet et votre téléphone.");
      return;
    }
    setLoading(true);
    const res = await academyCohortesApi.joinWaitlist(courseId, {
      nomComplet: name.trim(),
      telephone: phone.trim(),
      email: email.trim() || undefined,
    });
    setLoading(false);
    if (!res.ok) {
      onError(res.error || "Impossible de rejoindre la liste d'attente.");
      return;
    }
    setDone(true);
  };

  return (
    <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
      {done ? (
        <p className="text-sm font-semibold text-emerald-700">
          Vous êtes inscrit sur la liste d&apos;attente. Notre équipe vous contactera dès qu&apos;une place se libère.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <p className="text-sm font-bold text-navy-900">
            {complet ? "Session complète — Rejoindre la liste d'attente" : "Inscriptions fermées — Liste d'attente"}
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nom complet *"
              className="rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Téléphone *"
              className="rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm"
            />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail (optionnel)"
              className="rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          <Button type="submit" size="sm" variant="secondary" loading={loading}>
            Rejoindre la liste d&apos;attente
          </Button>
        </form>
      )}
    </div>
  );
};
