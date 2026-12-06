import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useSystemConfig, type TeamMemberItem } from "@/config/system-config";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { buttonClass } from "@/shared/ui";
import { idFromUrl, parseHighlight, splitStep } from "../../components/cofounder/helpers";
import { StorySection } from "../../components/cofounder/StorySection";
import { CofounderBio } from "./CofounderBio";
import { CofounderFooter } from "./CofounderFooter";
import { CofounderHero } from "./CofounderHero";
import { CofounderHighlights } from "./CofounderHighlights";

export const CofounderProfilePage: React.FC = () => {
  const { leadership } = useSystemConfig();
  const { navigate } = useSiteNav();
  const [id, setId] = useState<string | null>(idFromUrl);

  useEffect(() => {
    const onPop = () => setId(idFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const members = useMemo(
    () => (leadership?.items ?? []).filter((m) => m.active !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [leadership],
  );
  const member: TeamMemberItem | undefined = members.find((m) => m.id === id) ?? members[0];

  // Titre du profil seulement quand un cofondateur précis est demandé (?id=) : /equipe garde « Notre équipe ».
  const requested = !!id && member?.id === id;
  useEffect(() => {
    if (requested && member) document.title = `${member.name} — SEN AURA TECH`;
  }, [requested, member]);

  if (!member) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <p className="text-[16px] text-ink-600">Cette présentation n'est pas disponible.</p>
        <button type="button" onClick={() => navigate("ecosystem")} className={buttonClass("primary", "md", "mt-6")}>
          Voir l'équipe
        </button>
      </div>
    );
  }

  const steps = (member.achievements ?? []).map(splitStep);
  const domains = (member.domains?.length ? member.domains : (member.expertises ?? [])).slice(0, 4);
  // Compétences complémentaires : celles qui ne figurent pas déjà dans les domaines (pas de doublon affiché)
  const extraExpertises = (member.expertises ?? []).filter((e) => !domains.includes(e));
  const vision = member.vision || member.focus;
  const highlights = (member.highlights ?? []).map(parseHighlight).filter((h) => h.value);
  const others = members.filter((m) => m.id !== member.id);

  return (
    <div className="bg-ink-50/60 pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate("ecosystem")}
          className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" /> Notre équipe
        </button>
      </div>

      {/* ================= Héros ================= */}
      <CofounderHero member={member} />

      {/* ================= Parcours · Domaines · Vision ================= */}
      <StorySection key={member.id} steps={steps} domains={domains} extraExpertises={extraExpertises} vision={vision} />

      {/* ================= Présentation complète ================= */}
      <CofounderBio member={member} />

      {/* ================= Chiffres clés ================= */}
      {highlights.length > 0 && <CofounderHighlights highlights={highlights} />}

      <CofounderFooter others={others} navigate={navigate} setId={setId} />
    </div>
  );
};
