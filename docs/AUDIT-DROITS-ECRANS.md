# Audit des droits d'équipe à l'écran

**Date** : 4 décembre 2026. **Périmètre** : console d'administration vue par un membre de l'équipe (compte ordinaire qui a reçu
un rôle d'équipe) : les 19 entrées de `src/features/account/config/menus/staff.ts`, avec leurs dialogues, tableaux et cartes.

**Règle demandée par le propriétaire** : ce que le rôle ne permet pas **n'apparaît pas**. Il ne suffit pas de griser ou de
désactiver l'élément, ni de compter sur le refus du serveur. Cela vaut pour les boutons, les actions de ligne, les sous-onglets,
les sections, les liens et compteurs vers d'autres écrans et les champs éditables (affichés en lecture seule sans « modifier »).
Le super-administrateur (compte ADMIN) voit tout.

**Sources des droits** : route API appelée par l'élément → permission déclarée dans `api/contracts/v1/permissions.json` et
`api/docs/PERMISSIONS.md` (copie : `src/services/api/contract/route-permissions.ts`). Une route **sans permission d'équipe**, ou
une ressource **réservée**, n'est accessible qu'au super-administrateur. Le faux serveur le confirme : sa garde centrale,
`mock/handlers/equipe/guard.ts`, ne considère un membre comme admin que sur les routes qui déclarent une permission qu'il détient.

Légende de la colonne « Avant » :
- **OK** : l'élément était déjà masqué correctement.
- **À CORRIGER** : il apparaissait (ou était seulement désactivé, ou affichait une erreur 403) sans le droit. Il est corrigé.

## Mécanisme retenu (partagé, dans le contrat de la coque `@/shared/shell`)

| Brique | Rôle |
| --- | --- |
| `useRights({ clé: ["ressource", "action"] \| "superAdmin" })` | Calcule en un seul appel tous les droits d'un écran (`can.edit`, `can.readOrders`…). Remplace les séries de `useCan`. |
| `<Can resource action>` / `<Can superAdmin>` (option `fallback`) | Entoure un bouton ou une section : rien n'est rendu sans le droit. |
| `allowIf(can.x, action)` (existant) | Action de ligne d'un `DataTable` : la propriété `hidden` est forcée à vrai sans le droit. |
| `useAllowed([{ id, label, need }])` | Filtre les sous-onglets et sections d'un écran selon leur droit `need`. |
| `useCanOpenTab(tab)` | Lien, bouton ou compteur qui mène à un autre onglet : applique la même règle que le menu. |
| `canOpenAdminTab` (modifié) | Un onglet n'entre dans le menu que si le membre a **« lire »** sur l'une de ses ressources. Exception : `contenu.site`, qui n'a pas d'action « lire » au catalogue. |
| `TeamMemberConsole` (modifié) | À l'entrée, ouvre le premier onglet permis. Un écran hors droits atteint ensuite (lien, retour arrière, rôle changé) affiche **« Vous n'avez pas accès à cette page »** avec « Revenir à mon espace ». Ce message n'existait pas : la console redirigeait sans rien dire. |
| `DataTable` (modifié) | La colonne « Actions » disparaît quand aucune action n'est visible sur la page. |

## Menu et console

| Élément | Droit | Avant |
| --- | --- | --- |
| Entrée de menu d'un onglet dont le membre n'a qu'une action autre que « lire » | « lire » sur une ressource de l'onglet | À CORRIGER (le menu acceptait n'importe quelle action) |
| Écran hors droits atteint par un lien ou par la navigation | message « Vous n'avez pas accès à cette page » | À CORRIGER (redirection silencieuse) |
| Tableau de bord, Équipe & droits, Pilotage du site, Sécurité & pare-feu | super-administrateur (absents de `ADMIN_TAB_RESOURCES`) | OK |
| Badges de compteur du menu | aucun badge dans l'espace Équipe | OK |

## Devis & projets (`devis.devis`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Onglet (liste) | GET /api/db/quotes | devis.devis : lire | OK, mais la liste restait **vide** pour un membre (chargée seulement pour l'ADMIN) ; elle se charge maintenant à l'ouverture (`useMemberQuotes`) |
| Bouton « Nouveau devis » | POST /api/quotes/submit (aucune permission d'équipe) | super-administrateur | À CORRIGER (lié à « modifier » : le devis aurait été créé au nom du membre) |
| Action « Chiffrer » / « Modifier » | PUT /api/quotes/:id/proposal | devis.devis : modifier | OK |
| Action « Mettre en étude » | POST …/devis/:id/etude | devis.devis : modifier | OK |
| Action « Détail » | (lecture) | devis.devis : lire | OK |
| Lien « WhatsApp » vers le client | lien externe | devis.devis : lire | OK |
| Action « Annuler ce devis accepté » | POST …/devis/:id/annulation | devis.devis : supprimer | OK |
| Action « Supprimer » | DELETE /api/quotes/:id (aucune permission d'équipe) | super-administrateur | À CORRIGER (lié à « supprimer », alors que le serveur refuse le membre) |
| Détail : « PDF » | (local) | devis.devis : lire | OK |
| Détail : « Mettre en étude » | POST …/etude | devis.devis : modifier | À CORRIGER |
| Détail : « Marquer refusé » | PUT /api/quotes/:id/decision (aucune permission) | super-administrateur | À CORRIGER |
| Détail : « Marquer accepté » | PUT /api/quotes/:id/decision | super-administrateur | À CORRIGER |
| Détail : « Établir / Modifier la proposition » | PUT /api/quotes/:id/proposal | devis.devis : modifier | À CORRIGER |

## Comptes & rôles (`identite.comptes`, `identite.profils`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Carte « Comptes utilisateurs » (tableau) | GET /api/db/users | identite.comptes : lire | À CORRIGER (affichée avec l'erreur 403 pour un membre qui n'a que les profils) |
| En-tête « Créer et gérer les rôles » | onglet Équipe | super-administrateur | OK |
| En-tête « Parcourir les espaces » | onglet Espaces | plateforme.espaces : lire | OK |
| « Réinitialiser un PIN » (barre d'outils) | POST …/reset-pin | identite.comptes : modifier | OK |
| « Nouveau compte » | POST /api/admin/users | identite.comptes : creer | OK |
| Colonne « Rôle » (liste déroulante) | PUT /api/admin/users/:id | identite.comptes : modifier | À CORRIGER (liste grisée ; c'est maintenant un libellé en lecture seule) |
| Action « Voir son espace » | POST …/view-as (réservée) | super-administrateur | OK |
| Action « Valider le compte » | PUT …/users/:phone/status | identite.comptes : modifier | OK |
| Action « Réinitialiser le PIN » | POST …/reset-pin | identite.comptes : modifier | OK |
| Action « Suspendre » | PUT …/status | identite.comptes : modifier | OK |
| Action « Réactiver » | PUT …/status | identite.comptes : modifier | OK |
| Action « Supprimer » | DELETE /api/admin/users/:id | identite.comptes : supprimer | OK |
| Actions sur une ligne de compte ADMIN vue par un membre | refusées par le serveur (séparation des pouvoirs) | super-administrateur | À CORRIGER (désactivées ; elles sont maintenant masquées) |
| Carte « Profils professionnels » | GET /api/admin/profiles | identite.profils : lire | À CORRIGER (affichée avec l'erreur 403 pour un membre qui n'a que les comptes) |
| Profils : « Activer », « Mettre en attente », « Suspendre » | PUT …/profiles/:id/status | identite.profils : valider | OK |
| Profils : « Supprimer » | DELETE …/profiles/:id | identite.profils : supprimer | OK |

## Avis & fiabilité (`avis.fiabilite`, `avis.avis`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Chiffres clés et tableau « Indice de fiabilité » | GET /api/admin/reliability | avis.fiabilite : lire | À CORRIGER (erreur 403 affichée pour un membre qui n'a que les avis ; c'est maintenant une note d'information) |
| « Actualiser » | GET /api/admin/reliability | avis.fiabilite : lire | À CORRIGER (même section) |
| Action « Voir les avis » | GET /api/admin/reviews | avis.avis : lire | OK |
| Action « Suspendre / Réactiver le compte » | PUT /api/admin/users/:phone/status | identite.comptes : modifier | OK |
| Dialogue des avis : « Masquer / Publier » | PUT /api/admin/reviews/:id/status | avis.avis : valider | OK |

## Parcourir les espaces (`plateforme.espaces`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Cartes des espaces et choix du compte | GET /api/admin/spaces | plateforme.espaces : lire | OK |
| « Actualiser » / « Réessayer » | GET /api/admin/spaces | plateforme.espaces : lire | OK |
| « Ouvrir l'espace … » (×6) | POST /api/admin/view-as/:userId (identite.consultations, réservée) | super-administrateur | À CORRIGER |

## Ambassadeurs (`ambassadeurs.*`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Lien « Gérer les partenaires » | onglet Partenaires | ouverture de l'onglet `partners` | OK (aligné sur la règle du menu) |
| Chargement des données (5 appels) | GET candidatures, prospects, commissions, retraits, statistiques | « lire » de chaque ressource | À CORRIGER (tout était demandé et un bandeau d'erreur 403 s'affichait) |
| Sous-onglet « Candidatures » | GET …/applications | ambassadeurs.candidatures : lire | À CORRIGER |
| Sous-onglet « Ambassadeurs & QR » | GET …/applications | ambassadeurs.candidatures : lire | À CORRIGER |
| Sous-onglet « Prospects » | GET …/prospects | ambassadeurs.prospects : lire | À CORRIGER |
| Sous-onglet « Commissions & retraits » | GET …/payouts, …/commissions | ambassadeurs.retraits ou ambassadeurs.commissions : lire | À CORRIGER |
| Compteur « Ambassadeurs actifs » (ouvre un sous-onglet) | — | ambassadeurs.candidatures : lire | À CORRIGER |
| Compteur « Candidatures en attente » | — | ambassadeurs.candidatures : lire | À CORRIGER |
| Compteur « Pipeline » | — | ambassadeurs.prospects : lire | À CORRIGER |
| Compteur « À verser » | — | ambassadeurs.retraits ou ambassadeurs.commissions : lire | À CORRIGER |
| Candidatures : « Détails », lien WhatsApp | (lecture) | ambassadeurs.candidatures : lire | OK |
| Candidatures : « Refuser » / « Valider » (tableau et dialogue) | POST …/applications/:id/status | ambassadeurs.candidatures : valider | OK |
| QR : « PNG », « PDF », « Lien » | (local) | ambassadeurs.candidatures : lire | OK |
| QR : « Suspendre » / « Réactiver » | POST …/applications/:id/status | ambassadeurs.candidatures : valider | OK |
| Prospects : « Nouveau prospect » | route sans permission d'équipe | super-administrateur | OK |
| Prospects : liste « Changer l'étape » | route sans permission d'équipe | super-administrateur | À CORRIGER (liste grisée ; elle est maintenant masquée et le badge d'étape reste affiché) |
| Prospects : « Vérifier » l'antériorité | (lecture locale) | ambassadeurs.prospects : lire | OK |
| Retraits : section « Retraits à verser » et « Retraits traités » | GET …/payouts | ambassadeurs.retraits : lire | À CORRIGER |
| Retraits : « Marquer versé » (et sa colonne) | POST …/payouts/:id/process | ambassadeurs.retraits : valider | À CORRIGER (bouton masqué mais colonne « Action » vide laissée) |
| « Grand livre des commissions » et ses filtres | GET …/commissions | ambassadeurs.commissions : lire | À CORRIGER |

## Partenaires (`partenaires.partenaires`, `partenaires.projets`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Carte « Partenaires » (liste) | GET /api/partners | partenaires.partenaires : lire | À CORRIGER (erreur 403 affichée pour un membre qui n'a que les projets ; c'est maintenant une note d'information) |
| « Nouveau projet » (en-tête) | POST /api/v1/partenaires/admin/projets | partenaires.projets : creer | OK |
| Action « Projets & commissions » | GET /api/partners/projects | partenaires.projets : lire | OK |
| Action « Voir son espace » | view-as (réservée) | super-administrateur | OK |
| Actions « Valider / Réactiver », « Suspendre le badge », « Remettre en attente », « Refuser » | PUT /api/partners/:id/status | partenaires.partenaires : valider | OK |
| Dialogue des projets : « Nouveau projet » | POST …/projets | partenaires.projets : creer | OK |
| Dialogue des projets : « Marquer livré », « Marquer payé », « Annuler le projet » | PUT …/projets/:id/statut | partenaires.projets : modifier | OK |

## Recrutement & candidatures (`contenu.talents`, `contenu.recrutement`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| En-tête « Candidatures partenaires » | onglet Partenaires | ouverture de l'onglet `partners` | OK (aligné sur la règle du menu) |
| En-tête « Candidatures ambassadeurs » | onglet Ambassadeurs | ouverture de l'onglet `ambassadors` | OK (aligné sur la règle du menu) |
| Sous-onglet « Candidatures » | GET …/candidatures-cv | contenu.talents : lire | OK |
| Sous-onglet « Offres » | GET …/offres-recrutement | contenu.recrutement : lire | OK |
| Candidatures : « Ouvrir » | GET …/candidatures-cv/:id | contenu.talents : lire | OK |
| Panneau de candidature : champs « Statut » et « Note interne » | PUT …/candidatures-cv/:id/statut | contenu.talents : modifier | À CORRIGER (champs désactivés ; ils sont maintenant affichés en lecture seule) |
| Panneau de candidature : « Enregistrer » | même route | contenu.talents : modifier | OK |
| Offres : « Nouvelle offre » | POST …/offres-recrutement | contenu.recrutement : creer | OK |
| Offres : « Candidatures » | (filtre) | contenu.talents : lire | OK |
| Offres : « Modifier », « Publier / Republier », « Marquer pourvue », « Fermer » | PUT …/offres-recrutement/:id(/statut) | contenu.recrutement : modifier | OK |

## Boutique & ventes (`commerce.produits`, `commerce.commandes`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Carte « Catalogue produits » | GET /api/vendor/products | commerce.produits : lire | À CORRIGER (toujours affichée) |
| « Ajouter un produit » | POST /api/db/products | commerce.produits : creer | OK |
| Action « Modifier le stock » | PUT /api/db/products/:id | commerce.produits : modifier | OK |
| Action « Supprimer » | DELETE /api/db/products/:id | commerce.produits : supprimer | OK |
| Carte « Commandes clients » | GET /api/db/orders | commerce.commandes : lire | À CORRIGER (toujours affichée) |
| Actions « Confirmer le paiement », « Marquer expédiée », « Marquer livrée », « Annuler » | PUT /api/db/orders/:id | commerce.commandes : modifier | OK |

## Paiements (`paiements.*`, `documents.factures`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Sous-onglet « Encaissements » | GET …/admin/paiements | paiements.paiements : lire | À CORRIGER (toujours proposé) |
| Sous-onglet « Factures » | GET /api/v1/documents/documents | documents.factures : lire | À CORRIGER |
| Sous-onglet « Reversements » | GET …/admin/reversements | paiements.reversements : lire | À CORRIGER |
| Sous-onglet « Moyens de paiement » | GET …/admin/moyens (réservée) | super-administrateur | À CORRIGER (proposé au membre, avec l'erreur 403) |
| Encaissements : « Confirmer », « Rembourser » | POST …/confirmation, …/remboursements | paiements.paiements : valider | OK |
| Encaissements : « Déclarer un échec » | POST …/echec | paiements.paiements : modifier | OK |
| Encaissements : « Annuler le paiement » | POST …/annulation | paiements.paiements : supprimer | OK |
| Factures : « Vérification publique » | lien public | documents.factures : lire | OK |
| Factures : « Annuler la facture » | POST …/factures/:numero/annulation | documents.factures : supprimer | OK |
| Reversements : « Traiter » | POST …/reversements/:id/decision | paiements.reversements : valider | OK |
| Moyens : champs et « Enregistrer » | PUT …/moyens/:operateur (réservée) | super-administrateur | OK (section désormais invisible pour un membre) |

## Academy & cours (`academy.formations`, `academy.inscriptions`, `academy.reversements`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Compteurs « Formations », « Publiées » et carte « Formations » | GET /api/trainer/courses | academy.formations : lire | À CORRIGER (toujours affichés) |
| « Nouvelle formation » | POST /api/courses | academy.formations : creer | OK |
| Action « Publier / Masquer » | PUT /api/courses/:id | academy.formations : modifier | OK |
| Action « Supprimer » | DELETE /api/courses/:id | academy.formations : supprimer | OK |
| Compteurs « Apprenants », « Formations terminées » et carte « Apprenants » | GET /api/trainer/students | academy.inscriptions : lire | À CORRIGER (toujours affichés) |
| Apprenants : « Aperçu du certificat » | (local) | academy.inscriptions : lire | OK |
| Carte « Inscriptions à encaisser » (et son « Actualiser ») | GET …/academy/enrollments | academy.inscriptions : lire | À CORRIGER (bandeau d'erreur 403 et « Réessayer » vus dans le navigateur) |
| Inscriptions : « Valider », « Refuser » | POST …/enrollments/:id/decision | academy.inscriptions : valider | OK |
| Carte « Retraits des formateurs » | GET …/academy/payouts | academy.reversements : lire | À CORRIGER |
| Retraits : « Marquer versé », « Refuser » | POST …/payouts/:id/process | academy.reversements : valider | OK |

## Logs & métriques (`plateforme.journal`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Carte « Santé de l'API » et « Vérifier » | GET /api/health (public) | lecture | OK |
| Journal d'audit et « Actualiser » | GET /api/admin/audit-log | plateforme.journal : lire | OK |
| Journal d'activité reconstitué et ses filtres | (données déjà chargées) | lecture | OK (aucune action d'écriture) |

## Interventions & missions (`prestations.*`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Carte « Missions des prestataires » et « Actualiser » | GET /api/pro/missions | prestations.missions : lire | À CORRIGER (toujours affichée) |
| « Publier une mission » (et son choix de devis) | POST …/admin/missions | prestations.missions : creer | OK |
| Action « Annuler la mission » | POST …/missions/:id/annulation | prestations.missions : supprimer | OK |
| Action « Interrompre la mission » | POST …/missions/:id/interruption | prestations.missions : modifier | OK |
| Compteurs et carte « Réservations marketplace » | GET /api/db/bookings | prestations.reservations : lire | À CORRIGER (toujours affichés) |

## Support (`support.tickets`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Compteurs, tableau, « Actualiser », « Voir le ticket » | GET /api/tickets | support.tickets : lire | OK |
| Dialogue : liste « Statut du ticket » | PUT /api/tickets/:id/status | support.tickets : modifier | À CORRIGER (liste grisée ; elle est maintenant masquée et le badge de statut reste affiché) |
| Dialogue : « Répondre au client » | route sans permission d'équipe | super-administrateur | OK |

## Paramètres (`contenu.site`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| Sous-onglet « Configuration du site » (champs) | PUT /api/admin/config | contenu.site : modifier | OK (l'onglet n'existe qu'avec ce droit) |
| « Exporter » (téléchargement local) | — | contenu.site : modifier | OK |
| « Importer », « Valeurs par défaut », barre d'enregistrement | PUT /api/admin/config | contenu.site : modifier | OK |
| Sous-onglet « Barèmes » (6 barèmes) | …/baremes-* (toutes réservées) | super-administrateur | À CORRIGER (proposé au membre ; chaque barème renvoyait 403) |
| Barèmes : « Publier une version » | POST …/baremes-* | super-administrateur | OK (`useCan` sur la ressource réservée) |

## Visuels du site (`contenu.visuels`)

| Élément | Route | Droit | Avant |
| --- | --- | --- | --- |
| « Remplacer » | PUT …/visuels/:slot | contenu.visuels : modifier | OK |
| « Retirer » | DELETE …/visuels/:slot | contenu.visuels : modifier | OK |
| Brouillons : « Restaurer » | POST …/brouillons/:id/restauration | contenu.visuels : modifier | OK |
| Brouillons : « Supprimer définitivement » (code PIN) | POST …/suppression-definitive (contenu.corbeille, réservée) | super-administrateur | OK |

## Bilan

- **Éléments audités** : 125 lignes, soit 158 boutons, liens, actions de ligne, sous-onglets, sections, compteurs et champs
  (une ligne qui cite plusieurs libellés « … » compte pour autant d'éléments).
- **Mal masqués, tous corrigés** : 44 lignes, soit 52 éléments.
- **Reste hors du périmètre « affichage »** (à traiter à part) :
  - Les commandes et réservations ne sont préchargées à la connexion que pour l'ADMIN (`fetchInitialData(isAdmin)`). Un membre
    qui a le droit de les lire voit des listes vides, comme les devis avant ce correctif.
  - « Certification des prestataires » (`AdminProsTab`, `prestations.prestataires : valider`) n'a pas d'entrée dans le menu
    d'administration. Un membre qui a ce droit ne peut donc pas l'exercer.
- **Vérification dans le navigateur** : captures dans `/tmp/claude-1000/s/965009725003/scratchpad/qa2/shots/droits/`. Le
  préfixe `avant-*` désigne l'état avant le correctif, `apres-*` l'état après.
