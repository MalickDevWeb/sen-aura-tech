import React from "react";

const inlineText = (value: string) =>
  value.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={index} className="font-semibold text-navy-900">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );

export const BootcampDescription: React.FC<{ description: string }> = ({ description }) => (
  <div className="mt-2 flex-1 space-y-1.5 text-[13.5px] leading-6 text-ink-600">
    {description.split("\n").map((line, index) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={index} className="h-1" />;
      if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
        return (
          <div key={index} className="flex gap-2">
            <span aria-hidden="true" className="text-gold-600">
              •
            </span>
            <p>{inlineText(trimmed.slice(2))}</p>
          </div>
        );
      }
      if (trimmed.startsWith("## ")) {
        return (
          <p key={index} className="pt-1 font-bold text-navy-900">
            {inlineText(trimmed.slice(3))}
          </p>
        );
      }
      return <p key={index}>{inlineText(trimmed)}</p>;
    })}
  </div>
);
