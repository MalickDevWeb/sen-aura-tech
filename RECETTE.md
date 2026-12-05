# Recette par profil — SEN AURA TECH

Objectif : vérifier, profil par profil, ce que chaque utilisateur peut **réellement** faire.
Connexion : bouton **Espace client**, avec un compte de recette par profil (fichier `COMPTES_RECETTE`, gardé hors du
dépôt). Les parcours automatiques correspondants : `npm run test:recette` (scripts/recette/parcours/).
Astuce : recharger la page (F5) après chaque action importante — la donnée doit être conservée.

Légende : ☐ à tester · ✅ OK · ❌ problème (noter la page et l'action)

---

## 0. Visiteur (sans compte)
- ☐ Accueil : recherche, « Découvrir nos services », « Nous contacter »
- ☐ Nos Services → chaque pôle → cliquer une offre ouvre le devis pré-rempli
- ☐ Simulateur (Solutions / Infrastructures / Conseil) → « Demander ce devis »
- ☐ Demande de devis complète → à la fin, connexion demandée ; nom / téléphone / e-mail **déjà remplis**
- ☐ Boutique : filtres, fiche produit, ajouter au panier, panier, commande express
- ☐ Marketplace : filtres métier / ville / note, réserver un pro
- ☐ Academy : formations, fiche, « S'inscrire » (connexion demandée), vérifier un certificat
- ☐ Écosystème : présentation des 3 cofondateurs (clic sur une carte), devenir partenaire
- ☐ Ambassadeurs : simulateur, candidature en 4 étapes
- ☐ Contact : formulaire → WhatsApp
- ☐ Mode clair / sombre, devise FCFA / EUR, menu mobile

## 1. Client
- ☐ Vue d'ensemble : tuiles Devis / Commandes / Formations / Messages avec de vrais chiffres
- ☐ Mes devis : ouvrir une proposition, **accepter** ou **refuser**, télécharger le PDF
- ☐ Mes commandes : statut, détail
- ☐ Mes factures : ouvrir et télécharger une facture
- ☐ Techniciens réservés · Mes formations (progression)
- ☐ Messages & support : créer un ticket, le retrouver après rechargement
- ☐ Sécurité du compte : changer le PIN (ancien + nouveau)
- ☐ Activer un profil Pro / Vendeur / Formateur · devenir ambassadeur
- ☐ Ne voit **aucune** donnée d'un autre client

## 2. Prestataire Pro
- ☐ Demandes disponibles : accepter une mission (elle passe dans « En cours »)
- ☐ Interventions en cours : changer l'étape, clôturer avec un rapport
- ☐ Portfolio : ajouter / modifier / supprimer une réalisation (photo)
- ☐ Portefeuille : solde réel, demande de retrait (plafonnée au solde)
- ☐ Profil certifié & zones : ajouter une zone d'intervention
- ☐ Ne peut pas se donner une note ou le badge « certifié »

## 3. Vendeur (tester avec Vendeur A puis Vendeur B)
- ☐ Mes produits : uniquement **ses** produits ; stock +/−, modifier, supprimer
- ☐ Publier un produit (photos, prix, stock) → visible dans la Boutique publique
- ☐ Commandes reçues : uniquement les commandes contenant **ses** produits ; changer le statut
- ☐ Commande mixte (produits A + B) : chaque vendeur ne voit que **ses lignes**
- ☐ Ventes & statistiques : chiffres calculés sur ses vraies commandes
- ☐ Fiche boutique : modifier et retrouver après rechargement

## 4. Formateur (tester avec Formateur A puis Formateur B)
- ☐ Mes formations : uniquement **ses** formations ; aperçu, modifier, supprimer
- ☐ Publier un module → visible dans l'Academy publique
- ☐ Inscrits & certifications : élèves de ses formations uniquement
- ☐ Portefeuille & honoraires · Profil formateur

## 5. Ambassadeur
- ☐ Vue d'ensemble · Profil & badge QR (télécharger le badge)
- ☐ Mes prospects : ajouter, changer le statut (sauf « signé » / « payé », réservés à l'admin)
- ☐ Projets signés · Commissions · demande de retrait (plafonnée)
- ☐ Kit marketing (visuel personnalisé, messages avec son code) · Classement
- ☐ Son matricule personnel (pas de compte partagé)

## 6. Partenaire
- ☐ Ses projets · statistiques · demande de paiement — uniquement ses données
- ☐ « Mon badge partenaire » : carte officielle + QR code, téléchargement PNG / PDF, lien copié
- ☐ Scanner le QR (ou ouvrir `/?tab=ecosystem&partenaire=PART-001`) → « Partenaire officiel SEN AURA TECH vérifié »
- ☐ Admin → Partenaires : QR de chaque partenaire, « Suspendre le badge » → la vérification affiche « suspendu »

## 7. Administrateur
- ☐ Vue d'ensemble : tuiles réelles + graphique « Activité sur 30 jours » (7 / 30 / 90 j)
- ☐ Comptes & rôles : changer un rôle, suspendre, supprimer, réinitialiser un PIN
- ☐ Comptes & rôles → Profils professionnels : activer / mettre en attente / suspendre
- ☐ Devis & projets : envoyer une proposition chiffrée, suivre la décision du client
- ☐ Boutique, Academy, Missions, Support (tickets), Logs, Sécurité & pare-feu
- ☐ Ambassadeurs : valider / refuser une candidature, signer un projet, payer une commission
- ☐ Configuration du site : modifier un texte, l'équipe dirigeante (photo Cloudinary), la maintenance
       → la modification est visible par **tous** les visiteurs
- ☐ **Voir comme** un utilisateur (lecture seule, bandeau « Mode consultation », aucune modification possible)
- ☐ **Parcourir les espaces** (Client, Pro, Vendeur, Formateur, Ambassadeur) pour contrôler les écrans

---
Problèmes constatés : les noter ici (profil · page · action · ce qui se passe) et me les envoyer.
