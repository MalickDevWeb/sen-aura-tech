import React from "react";
import type { TeamMemberItem } from "@/config/system-config";

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** Photo du membre ou initiales sur fond marine. */
export const MemberPhoto: React.FC<{ member: TeamMemberItem; className?: string; textSize?: string }> = ({
  member,
  className = "",
  textSize = "text-[40px]",
}) =>
  member.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element -- URL libre saisie par l'administration (Cloudinary ou /images/team)
    <img
      src={member.avatar}
      alt={member.name}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`h-full w-full object-cover ${className || "object-top"}`}
    />
  ) : (
    <span
      className={`flex h-full w-full items-center justify-center bg-navy-900 font-display font-extrabold text-gold-500 ${textSize} ${className}`}
      aria-hidden="true"
    >
      {initials(member.name)}
    </span>
  );

/** Sépare « Cofondateur — Fonction » en deux lignes. */
export const splitRole = (role: string) => {
  const [title, ...rest] = role.split(/\s+—\s+/);
  return { title: rest.length ? title : "", detail: rest.length ? rest.join(" — ") : role };
};

/** Titre dont le dernier mot est mis en or (« Notre Équipe »). */
export const TitleWithAccent: React.FC<{ text: string }> = ({ text }) => {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return <>{text}</>;
  return (
    <>
      {words.slice(0, -1).join(" ")} <span className="text-gold-700">{words[words.length - 1]}</span>
    </>
  );
};
