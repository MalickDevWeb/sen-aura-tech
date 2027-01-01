export interface ProspectIdentity {
  name: string;
  city?: string;
  phone?: string;
  websiteUrl?: string;
}

export function normalizeProspectName(value: string): string {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  return normalized.replace(/\s+(sarl|sa|sas|sasu|sarln|snc|ets|eurl|gie|inc)\.?$/, "").trim();
}

export function normalizeProspectUrl(value?: string): string {
  if (!value) return "";
  try {
    const url = new URL(value);
    url.protocol = url.protocol.toLowerCase();
    url.hostname = url.hostname.toLowerCase();
    url.hash = "";
    url.search = "";
    if (url.pathname !== "/") url.pathname = url.pathname.replace(/\/+$/, "");
    return url.toString().replace(/\/$/, "");
  } catch {
    return value.trim().replace(/\/+$/, "");
  }
}

export function normalizeProspectPhone(value?: string): string {
  if (!value) return "";
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("221") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("00") && digits.length > 2) return `+${digits.slice(2)}`;
  if (/^7\d{8}$/.test(digits)) return `+221${digits}`;
  return digits;
}

export function prospectDuplicateKey(prospect: ProspectIdentity): string {
  const name = normalizeProspectName(prospect.name);
  const city = normalizeProspectName(prospect.city ?? "");
  const phone = normalizeProspectPhone(prospect.phone);
  return [name, city, phone].filter(Boolean).join("|");
}

export function prospectDuplicateKeyWithUrl(prospect: ProspectIdentity): string {
  return [
    normalizeProspectName(prospect.name),
    normalizeProspectName(prospect.city ?? ""),
    normalizeProspectPhone(prospect.phone),
    normalizeProspectUrl(prospect.websiteUrl),
  ]
    .filter(Boolean)
    .join("|");
}

export function isDuplicateProspect(existing: readonly ProspectIdentity[], candidate: ProspectIdentity): boolean {
  const candidateName = normalizeProspectName(candidate.name);
  const candidatePhone = normalizeProspectPhone(candidate.phone);
  return existing.some((item) => {
    if (candidatePhone && normalizeProspectPhone(item.phone) === candidatePhone) return true;
    return (
      candidateName !== "" &&
      normalizeProspectName(item.name) === candidateName &&
      normalizeProspectName(item.city ?? "") === normalizeProspectName(candidate.city ?? "")
    );
  });
}
