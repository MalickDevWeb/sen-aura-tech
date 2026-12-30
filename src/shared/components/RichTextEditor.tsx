import React, { useRef } from "react";
import { Bold, Italic, List, Underline } from "lucide-react";
import { Textarea } from "@/shared/ui";

interface RichTextEditorProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
  error?: string;
  className?: string;
}

type Mark = { before: string; after: string };

const MARKS: Record<string, Mark> = {
  bold: { before: "**", after: "**" },
  italic: { before: "_", after: "_" },
  underline: { before: "__", after: "__" },
};

const renderInline = (text: string): React.ReactNode[] => {
  const pattern = /(\*\*[^*\n]+\*\*|__[^\n]+__|_[^_\n]+_)/g;
  return text
    .split(pattern)
    .filter(Boolean)
    .map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
      if (part.startsWith("__") && part.endsWith("__")) return <u key={index}>{part.slice(2, -2)}</u>;
      if (part.startsWith("_") && part.endsWith("_")) return <em key={index}>{part.slice(1, -1)}</em>;
      return part;
    });
};

export const RichTextPreview: React.FC<{ value: string; className?: string }> = ({ value, className = "" }) => (
  <div className={`space-y-2 whitespace-pre-wrap text-[14px] leading-relaxed text-ink-700 ${className}`}>
    {value
      .split(/\n\n+/)
      .filter(Boolean)
      .map((paragraph, paragraphIndex) => {
        const lines = paragraph.split("\n");
        const listLines = lines.every((line) => /^-\s+/.test(line));
        if (listLines) {
          return (
            <ul key={paragraphIndex} className="list-disc space-y-1 pl-5">
              {lines.map((line, lineIndex) => (
                <li key={lineIndex}>{renderInline(line.replace(/^-\s*/, ""))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={paragraphIndex}>
            {lines.map((line, lineIndex) => (
              <React.Fragment key={lineIndex}>
                {lineIndex > 0 && <br />}
                {renderInline(line)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
  </div>
);

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  label,
  value,
  onChange,
  rows = 8,
  maxLength,
  placeholder,
  error,
  className,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const applyMark = (mark: Mark) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end);
    const next = `${value.slice(0, start)}${mark.before}${selected || "texte"}${mark.after}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + mark.before.length, end + mark.before.length);
    });
  };

  const applyList = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || "Premier élément";
    const list = selected
      .split("\n")
      .map((line) => `- ${line.replace(/^-\s*/, "")}`)
      .join("\n");
    onChange(`${value.slice(0, start)}${list}${value.slice(end)}`);
  };

  const toolbarButton = (title: string, icon: React.ReactNode, onClick: () => void) => (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-600 hover:bg-ink-100 hover:text-navy-900"
    >
      {icon}
    </button>
  );

  return (
    <div className={className}>
      <div className="mb-2 flex items-center gap-1 rounded-xl border border-ink-200 bg-ink-50 p-1">
        {toolbarButton("Gras", <Bold className="h-4 w-4" />, () => applyMark(MARKS.bold))}
        {toolbarButton("Italique", <Italic className="h-4 w-4" />, () => applyMark(MARKS.italic))}
        {toolbarButton("Souligné", <Underline className="h-4 w-4" />, () => applyMark(MARKS.underline))}
        {toolbarButton("Liste à puces", <List className="h-4 w-4" />, applyList)}
      </div>
      <Textarea
        ref={textareaRef}
        label={label}
        rows={rows}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        error={error}
      />
      <p className="mt-1.5 text-[11.5px] text-ink-500">
        Gras : <strong>**texte**</strong> · Souligné : <u>__texte__</u> · Une ligne vide crée un nouveau paragraphe.
      </p>
    </div>
  );
};
