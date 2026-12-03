/**
 * Schémas zod du domaine « identité » (compte, code PIN) — mêmes règles pour le formulaire et le serveur.
 * Le nouveau PIN suit la règle partagée `pin` (4 chiffres, pas de suite triviale comme 1111 ou 1234).
 */
import { pin, z } from "@/shared/validation";

/** PIN actuel : seulement le format (il est vérifié par le serveur contre l'empreinte enregistrée). */
const currentPin = z
  .string({ message: "Le code PIN actuel est obligatoire." })
  .regex(/^\d{4}$/, "Le code PIN actuel doit contenir 4 chiffres.");

/** Corps de POST /api/auth/update-pin (revalidé par le serveur : 400 + fieldErrors). */
export const pinUpdateSchema = z.object({ currentPin, newPin: pin }).refine((d) => d.newPin !== d.currentPin, {
  message: "Le nouveau code PIN doit être différent de l'actuel.",
  path: ["newPin"],
});

/** Formulaire « Sécurité du compte » : mêmes règles + confirmation. */
export const pinChangeFormSchema = z
  .object({
    oldPin: currentPin,
    newPin: pin,
    confirmNewPin: z.string().min(1, { message: "Veuillez confirmer le nouveau code PIN." }),
  })
  .refine((d) => d.newPin === d.confirmNewPin, {
    message: "La confirmation du nouveau code PIN ne correspond pas.",
    path: ["confirmNewPin"],
  })
  .refine((d) => d.newPin !== d.oldPin, {
    message: "Le nouveau code PIN doit être différent de l'ancien.",
    path: ["newPin"],
  });
