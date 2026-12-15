import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const previousPublicApiUrl = process.env.NEXT_PUBLIC_API_URL;
const previousBackendUrl = process.env.API_BACKEND_URL;
delete process.env.NEXT_PUBLIC_API_URL;
process.env.API_BACKEND_URL = "https://api-test.senauratech.com";

const src = fileURLToPath(new URL("../src/", import.meta.url));
const jiti = createJiti(import.meta.url, { alias: { "@/": src, "@": src } });
const { getPublicProject } = await jiti.import("@/features/projects/server.ts");
const { projectSlugMatches } = await jiti.import("@/config/system-config/project-utils.ts");
const { tabForPath } = await jiti.import("@/shared/routes.ts");
const originalFetch = globalThis.fetch;
let published = false;
let calls = 0;
const cacheModes = [];

globalThis.fetch = async (input, options) => {
  assert.equal(String(input), "https://api-test.senauratech.com/api/config");
  cacheModes.push(options?.cache);
  calls++;
  const project = {
    id: "project-1",
    slug: "jamm-ak-xeewal",
    title: "Jàmm ak Xéewal",
    active: true,
    isPublished: true,
  };
  return new Response(
    JSON.stringify({
      config: {
        homeShowcase: {
          weeklySolutions: { items: published ? [project] : [] },
        },
      },
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
};

try {
  assert.equal(
    tabForPath("/projets/jamm-ak-xeewal"),
    "projects",
    "project detail deep links must stay on the projects tab",
  );
  assert.equal(await getPublicProject("jamm-ak-xeewal"), null, "unpublished listing should remain unavailable");
  published = true;
  const project = await getPublicProject("jamm-ak-xeewal");
  assert.equal(project?.title, "Jàmm ak Xéewal", "newly published projects should be visible on the next request");
  assert.equal(
    projectSlugMatches(project.project, "jamm-ak-xeewal"),
    true,
    "encoded and accented slugs must resolve consistently",
  );
  assert.equal(calls, 2, "each project lookup should fetch the current public configuration");
  assert.deepEqual(cacheModes, ["no-store", "no-store"], "project lookup must not use a stale Next.js data cache");
  globalThis.fetch = async () => {
    throw new Error("backend temporarily unavailable");
  };
  assert.equal(
    await getPublicProject("jamm-ak-xeewal"),
    null,
    "a temporary backend failure must not crash the project route",
  );
  console.log("Project detail freshness checks passed");
} finally {
  globalThis.fetch = originalFetch;
  if (previousPublicApiUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
  else process.env.NEXT_PUBLIC_API_URL = previousPublicApiUrl;
  if (previousBackendUrl === undefined) delete process.env.API_BACKEND_URL;
  else process.env.API_BACKEND_URL = previousBackendUrl;
}
