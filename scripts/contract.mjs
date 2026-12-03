/** Lance gen-api-contract.ts via jiti (TypeScript + alias « @/ » de tsconfig). Usage : `npm run contract`. */
import { createJiti } from "jiti";
import { fileURLToPath } from "node:url";

const src = fileURLToPath(new URL("../src/", import.meta.url));
const jiti = createJiti(import.meta.url, { alias: { "@/": src, "@": src } });
await jiti.import("./gen-api-contract.ts");
