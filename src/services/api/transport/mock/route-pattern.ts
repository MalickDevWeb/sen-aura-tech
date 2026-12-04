/** Motif de route Express-like (`/api/profiles/:id/switch`, `:id?` facultatif) → expression régulière et clés. */
export function compile(pattern: string): { regex: RegExp; keys: string[] } {
  const keys: string[] = [];
  const source = pattern
    .split("/")
    .map((segment) => {
      if (segment.startsWith(":")) {
        const optional = segment.endsWith("?");
        keys.push(segment.slice(1).replace(/\?$/, ""));
        return optional ? "?([^/]*)" : "([^/]+)";
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");
  return { regex: new RegExp(`^${source}/?$`), keys };
}
