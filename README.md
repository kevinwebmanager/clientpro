# CLIENTPRO — version initiale

Application web responsive en français pour la gestion des clients et des dettes en FCFA.

## Inclus
- Inscription / connexion Supabase Auth
- Tableau de bord (clients, dettes, remboursements)
- Ajout et recherche de clients
- Création de dettes
- Enregistrement de remboursements partiels ou complets
- Historique de remboursement en base
- Isolation des données par commerçant via RLS PostgreSQL
- Interface responsive mobile / desktop

## Démarrage
1. Installer Node.js 20 ou plus récent.
2. Créer un projet Supabase.
3. Ouvrir Supabase > SQL Editor et exécuter `supabase/schema.sql`.
4. Copier `.env.example` vers `.env` et renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
5. Dans un terminal :
   ```bash
   npm install
   npm run dev
   ```
6. Ouvrir l'adresse locale indiquée par Vite.

## Important avant production
- Ce dépôt est un socle fonctionnel initial, pas un service déjà déployé.
- Configurer les URL de redirection et la confirmation d'e-mail dans Supabase Auth.
- Ne jamais mettre la clé `service_role` dans le navigateur.
- Faire auditer les politiques RLS et tester avec deux comptes commerçants distincts avant d'utiliser de vraies données.
- La création des rôles administrateur et la gestion des abonnements nécessitent une fonction serveur sécurisée ; ne pas laisser un utilisateur se promouvoir admin depuis le client.
- Les ventes, dépenses, rapports et relances WhatsApp sont prévus pour les étapes suivantes ; ils ne sont pas encore inclus dans cette première version.
- Aucun paiement d'abonnement n'est activé à ce stade.
