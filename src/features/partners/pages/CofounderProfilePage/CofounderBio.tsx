import React from "react";
import { Linkedin, Mail, MessageCircle } from "lucide-react";
import type { TeamMemberItem } from "@/config/system-config";
import { buttonClass } from "@/shared/ui";
import { whatsappLink } from "@/services/notifications";

/** Présentation complète et liens de contact (LinkedIn, e-mail, WhatsApp). */
export const CofounderBio: React.FC<{ member: TeamMemberItem }> = ({ member }) => {
  if (!member.bio) return null;
  const whatsapp = member.phone ? whatsappLink(member.phone) : "";
  return (
    <section
      id="cofondateur-parcours"
      aria-labelledby="cofondateur-bio"
      className="mx-auto mt-6 max-w-7xl scroll-mt-24 px-4 sm:px-6 lg:px-8"
    >
      <div className="rounded-[24px] bg-white p-6 shadow-card ring-1 ring-ink-100 sm:p-8">
        <h2 id="cofondateur-bio" className="font-display text-[21px] font-extrabold text-navy-900">
          Présentation
        </h2>
        <p className="mt-4 max-w-4xl whitespace-pre-line text-[15px] leading-relaxed text-ink-700">{member.bio}</p>
        {(member.linkedin || member.email || whatsapp) && (
          <div className="mt-6 flex flex-wrap gap-2 border-t border-ink-100 pt-5">
            {member.linkedin && (
              <a
                href={member.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass("primary", "sm", "gap-2")}
              >
                <Linkedin className="h-4 w-4" /> LinkedIn
              </a>
            )}
            {member.email && (
              <a href={`mailto:${member.email}`} className={buttonClass("outline", "sm", "gap-2")}>
                <Mail className="h-4 w-4" /> E-mail
              </a>
            )}
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass("outline", "sm", "gap-2")}
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
