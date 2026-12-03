/** « Mon compte » (mappers/account.ts → toMyAccount) : réponse type Rust et faux serveur. */
import { call, check, jiti, keeps, login, logout } from "./_harness.mjs";

const { toMyAccount } = await jiti.import("@/services/api/mappers/account.ts");

const rust = toMyAccount({
  user: {
    id: "8c1f0d5e-0000-4000-8000-000000000001",
    phone: "+221 77 100 00 06",
    clean_phone: "771000006",
    email: null,
    full_name: "Cheikh Ba",
    role: "formateur_inconnu",
    region: "Saint-Louis",
    created_at: "2026-11-02T10:00:00Z",
  },
});
check(
  rust.user.fullName === "Cheikh Ba" && rust.user.cleanPhone === "771000006" && rust.user.email === undefined,
  "compte en snake_case → AccountDTO (e-mail null → absent)",
);
check(rust.user.role === "CLIENT", "rôle inconnu → CLIENT (le moins de droits)");

await login("771000006", "6666");
const raw = (await call("PATCH", "/api/v1/identite/comptes/moi", { region: "Saint-Louis" })).data;
keeps(raw, toMyAccount(raw), "compte modifié (faux serveur)");
logout();
