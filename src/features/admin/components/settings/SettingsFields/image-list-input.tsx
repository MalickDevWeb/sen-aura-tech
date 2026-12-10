import React, { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Upload, X } from "lucide-react";
import { Button } from "@/shared/ui";
import { uploadToCloudinary } from "@/services/api/cloudinary";

export const ImageListInput: React.FC<{
  label: string;
  hint?: string;
  value: string[];
  onChange: (urls: string[]) => void;
  folder: string;
  maxItems?: number;
}> = ({ label, hint, value, onChange, folder, maxItems = 8 }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ percent: number; stage: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upload = async (files: FileList) => {
    setError(null);
    const next = [...value];
    try {
      for (const file of Array.from(files)) {
        if (next.length >= maxItems) break;
        const result = await uploadToCloudinary(file, folder, "image", (percent, stage) =>
          setProgress({ percent, stage }),
        );
        if (!result.success || !result.secure_url) throw new Error(result.message || "Import refusé");
        next.push(result.secure_url);
      }
      onChange(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import impossible. Réessayez.");
      onChange(next);
    } finally {
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div>
      <p className="mb-1 text-[13px] font-semibold text-navy-900">{label}</p>
      {value.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {value.map((url, index) => (
            <li key={`${url}-${index}`} className="overflow-hidden rounded-xl border border-ink-200">
              <div className="h-24 bg-ink-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
              </div>
              <div className="flex items-center justify-between gap-1 p-1">
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Déplacer l'image ${index + 1} vers la gauche`}
                    disabled={index === 0}
                    icon={<ChevronLeft className="h-4 w-4" />}
                    onClick={() => move(index, -1)}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Déplacer l'image ${index + 1} vers la droite`}
                    disabled={index === value.length - 1}
                    icon={<ChevronRight className="h-4 w-4" />}
                    onClick={() => move(index, 1)}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Retirer l'image ${index + 1}`}
                  icon={<X className="h-4 w-4" />}
                  onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          icon={<Upload className="h-4 w-4" />}
          loading={!!progress}
          disabled={value.length >= maxItems}
          onClick={() => fileRef.current?.click()}
        >
          {progress ? `${progress.stage} ${progress.percent}%` : "Importer des photos"}
        </Button>
        <span className="text-[12px] text-ink-500">
          {value.length}/{maxItems} photos
        </span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            const files = event.target.files;
            if (files?.length) void upload(files);
          }}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[12.5px] text-danger-500">
          {error}
        </p>
      )}
      {hint && !error && <p className="mt-2 text-[12.5px] text-ink-600">{hint}</p>}
    </div>
  );
};
