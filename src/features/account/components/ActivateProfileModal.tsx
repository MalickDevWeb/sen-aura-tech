/**
 * Activation d'un profil professionnel (Vendeur, Prestataire, Formateur) sur le compte unique :
 * 1. choix du profil, 2. informations d'activité, 3. formule (prix réels de profilesConfig),
 * 4. confirmation. La demande est enregistrée via store.activateProfile (POST /api/profiles)
 * au statut « en attente de validation » : aucun paiement n'est encaissé ici.
 */
// Point d'entrée : le code est rangé dans ./ActivateProfileModal/
export { ActivateProfileModal } from "./ActivateProfileModal/ActivateProfileModal";
