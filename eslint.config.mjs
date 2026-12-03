/**
 * ESLint — garde-fous de structure (le style est géré par Prettier, voir .prettierrc.json).
 *
 * Règle principale : un fichier = un sujet, 400 lignes de code maximum (lignes vides et commentaires non comptés).
 * Aucune exception : un fichier qui dépasse se découpe (dossier du même nom, le fichier d'origine devient le point
 * d'entrée qui ré-exporte son API). npm run lint vérifie tout.
 */
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import nextPlugin from "@next/eslint-plugin-next";

const MAX_LINES = 400;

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
);
