import React, { type ChangeEvent } from "react";

interface ApplicationTrashPinFieldProps {
  pinRef: { current: string };
}

export const ApplicationTrashPinField: React.FC<ApplicationTrashPinFieldProps> = ({ pinRef }) => (
  <div className="space-y-2">
    <label htmlFor="ambassador-trash-pin" className="block text-sm font-semibold">
      PIN de confirmation (4 chiffres)
    </label>
    <input
      id="ambassador-trash-pin"
      type="text"
      inputMode="numeric"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      maxLength={4}
      defaultValue=""
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        const pin = event.target.value.replace(/\D/g, "").slice(0, 4);
        event.target.value = pin;
        pinRef.current = pin;
      }}
      className="w-full rounded-xl border border-ink-200 px-3 py-2 font-mono text-lg tracking-[0.35em]"
    />
  </div>
);
