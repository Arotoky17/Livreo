# Mise en service des op?rations et preuves de livraison

## Base existante
Sauvegarder la base. Sur une copie, v?rifier la pr?sence de la colonne livraisons.routePosition puis appliquer une seule fois le fichier backend/prisma/migrations/20261223000000_operations/migration.sql. Ce script ajoute deux dates et deux tables sans r??crire les commandes. Pour une installation vide, utiliser backend/init.sql seul. Ne pas ex?cuter les deux scripts sur une base neuve.

Les tables preuves_livraison et reglements ont la s?curit? par ligne activ?e. Le r?le PostgreSQL du serveur doit en ?tre propri?taire ou disposer des droits et politiques n?cessaires. Aucun acc?s public aux justificatifs. Sauvegarder aussi ces tables et limiter l'acc?s aux sauvegardes.

## API et interface
Configurer DATABASE_URL, DIRECT_URL, JWT_SECRET et CORS_ORIGIN dans le service backend. CORS_ORIGIN contient les origines autoris?es s?par?es par des virgules, sans barre oblique finale. TRUST_PROXY_HOPS=1 convient seulement si chaque requ?te passe par exactement un proxy de confiance. Le compteur de requ?tes est local ? chaque processus.
Depuis backend, ex?cuter npm ci avec les outils Prisma disponibles, puis npm start. V?rifier GET /api/health. Configurer VITE_API_URL avec le chemin /api du serveur dans le frontend puis compiler avec npm run build. Mettre les deux versions en service ensemble. Les anciennes interfaces ne fournissent pas de preuve.

## Parcours
- Le vendeur peut s?lectionner une destination sur la carte. Dans Mes commandes, ouvrir le panneau de modification pour corriger ou annuler une vente avant d?part.
- L?administrateur peut reprogrammer une course en ?chec selon l?heure de Madagascar ou confirmer que le colis a ?t? rendu au vendeur. Le retour cl?ture la commande avec le statut ANNULEE et une date de restitution.
- Le livreur confirme la remise avec le nom du r?ceptionnaire et une photo du colis. ?viter visages, pi?ces d?identit? et ?tiquettes lisibles. L?aper?u correspond au JPEG enregistr?. Les anciennes livraisons restent sans justificatif. La preuve est d?clarative et ne certifie pas l?identit?.
- Le vendeur et l?administrateur retrouvent la preuve dans le panneau des commandes. Le livreur la retrouve dans le d?tail de sa course.
- Dans Encaissements, confirmer la remise de caisse apr?s r?ception des fonds. Dans Reversements, confirmer ensuite le paiement au vendeur. Chaque op?ration exige une r?f?rence et porte sur le montant int?gral d?une course. Les paiements r?els se font en dehors de Livreo. V?rifier les anciennes op?rations avant toute saisie car les anciens r?glements externes ne sont pas connus du logiciel.
- La r?initialisation administrative remplace le mot de passe et invalide les anciennes sessions. Le b?n?ficiaire peut le modifier depuis son compte.

## V?rifications
Ex?cuter npm test ? la racine. Pour le parcours HTTP, cr?er une base jetable vide livreo_test sur 127.0.0.1, initialiser le sch?ma et d?finir LIVREO_TEST_DATABASE_URL uniquement dans le processus de test. Ex?cuter node backend/tests/operations.integration.js. Ce test ins?re des comptes et commandes fictifs. Ne jamais utiliser une base partag?e pour ce test.
