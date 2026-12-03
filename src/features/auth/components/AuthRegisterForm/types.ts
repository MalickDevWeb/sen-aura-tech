import type { AuthPrefill } from "../authPrefill";

export interface AuthRegisterFormProps {
  onSuccess?: () => void;
  onClose: () => void;
  setError: (err: string) => void;
  error: string;
  onShowProRegisteredModal: (data: any) => void;
  /** Lien « Déjà un compte ? Se connecter » */
  switchToLogin?: () => void;
  /** Nom, téléphone, e-mail déjà saisis (devis, connexion) */
  prefill?: AuthPrefill;
}
