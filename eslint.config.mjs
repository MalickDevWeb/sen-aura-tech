/**
 * ESLint — garde-fous de structure (le style est géré par Prettier, voir .prettierrc.json).
 *
 * Règle principale : un fichier = un sujet, 200 lignes de code maximum (lignes vides et commentaires non comptés).
 * Seule exception : les données du faux serveur (src/services/api/transport/mock), plafonnées à 400.
 * Ailleurs, pas d'exception ni de « eslint-disable » : un fichier qui dépasse se découpe (dossier du même nom, le fichier d'origine devient le point
 * d'entrée qui ré-exporte son API). npm run lint vérifie tout.
 */
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import nextPlugin from "@next/eslint-plugin-next";

const MAX_LINES = 200;
/** Faux serveur : jeux de données et routes simulées, plus volumineux par nature. */
const MOCK_MAX_LINES = 400;

const maxLines = (max) => ["error", { max, skipBlankLines: true, skipComments: true }];

export default tseslint.config(
  { ignores: ["node_modules/**", ".next/**", "public/**", "next-env.d.ts"] },
  {
    files: ["src/**/*.{ts,tsx}", "app/**/*.{ts,tsx}"],
    languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    // Plugins chargés pour que les commentaires « eslint-disable » existants restent valides
    plugins: {
      "react-hooks": reactHooks,
      "@typescript-eslint": tseslint.plugin,
      "@next/next": nextPlugin,
    },
    linterOptions: { reportUnusedDisableDirectives: "off" },
    rules: {
      "max-lines": maxLines(MAX_LINES),
      "react-hooks/rules-of-hooks": "error",
    },
  },
  { files: ["src/services/api/transport/mock/**/*.ts"], rules: { "max-lines": maxLines(MOCK_MAX_LINES) } },
);
