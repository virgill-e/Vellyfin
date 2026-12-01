# Vellyfin

[![CI](https://github.com/virgill-e/Vellyfin/actions/workflows/ci.yml/badge.svg)](https://github.com/virgill-e/Vellyfin/actions/workflows/ci.yml)

Client [Jellyfin](https://jellyfin.org) desktop pour macOS et Windows, avec téléchargement pour lecture hors ligne et synchronisation de la progression.

## Installer Vellyfin (pas à pas)

Il te faut :

- un ordinateur **Windows** ou un **Mac récent** (puce Apple M1, M2, M3…). Pour vérifier sur Mac : menu Pomme (le logo Apple en haut à gauche de l'écran) → **À propos de ce Mac** → la ligne « Puce » doit commencer par « Apple ». Les Mac avec processeur Intel ne sont pas pris en charge ;
- l'**adresse de ton serveur Jellyfin**, ton **nom d'utilisateur** et ton **mot de passe**. Demande-les à la personne qui gère le serveur.

### Étape 1 : télécharger le fichier

1. Ouvre la page **[Télécharger Vellyfin](https://github.com/virgill-e/Vellyfin/releases/latest)**.
2. Descends jusqu'à la section **Assets**.
3. Clique sur le fichier qui correspond à ton ordinateur :
   - sur **Windows** : le fichier qui se termine par **`-setup.exe`** ;
   - sur **Mac** : le fichier qui se termine par **`.dmg`**.

<img src="docs/install/telecharger.jpg" alt="Page de téléchargement : le fichier .dmg pour Mac et le fichier -setup.exe pour Windows sont entourés en rouge" width="700">

Ignore les autres fichiers de la liste, ils servent aux mises à jour automatiques.

### Étape 2 (Windows) : installer

1. Ouvre le dossier **Téléchargements** et double-clique sur le fichier `Vellyfin_…_x64-setup.exe`.
2. Windows affiche un écran bleu « Windows a protégé votre ordinateur ». C'est normal : Vellyfin est un projet personnel qui n'a pas payé de certificat Microsoft. Clique sur **Informations complémentaires** (petit lien souligné sous le texte).
3. Clique sur **Exécuter quand même** (bouton en bas de la fenêtre).
4. L'installation se fait toute seule en quelques secondes. Vellyfin se trouve ensuite dans le menu **Démarrer**.

Passe à l'[étape 3](#étape-3--se-connecter).

### Étape 2 (Mac) : installer

1. Ouvre le dossier **Téléchargements** et double-clique sur le fichier `Vellyfin_…_aarch64.dmg`.
2. Une fenêtre s'ouvre. Fais glisser l'icône **Vellyfin** sur le dossier **Applications**, puis ferme la fenêtre.
3. Ouvre le **Launchpad** (ou le dossier **Applications**) et clique sur **Vellyfin**.
4. Si le Mac affiche « Vellyfin est endommagé et ne peut pas être ouvert », clique sur **Annuler**. L'app n'est pas abîmée : le Mac bloque simplement les apps qui n'ont pas payé de certificat Apple. Il faut le débloquer une seule fois :
   1. Appuie en même temps sur les touches **⌘ Cmd** et **Espace**, tape `Terminal` puis appuie sur **Entrée**.
   2. Dans la fenêtre qui s'ouvre, copie-colle exactement cette ligne, puis appuie sur **Entrée** :

      ```
      xattr -dr com.apple.quarantine /Applications/Vellyfin.app
      ```

   3. Rien ne s'affiche : c'est normal. Ferme le Terminal et rouvre Vellyfin.

5. Au premier lancement, le Mac peut demander l'accès au **trousseau** (là où Vellyfin range ta connexion). Tape le mot de passe de ta session Mac et clique sur **Toujours autoriser**.

### Étape 3 : se connecter

1. Tape l'adresse de ton serveur Jellyfin, puis clique sur **Continuer**.
2. Choisis ton profil (ou **Autre utilisateur**), tape ton mot de passe et valide.

C'est fini. Les nouvelles versions s'installent automatiquement à l'ouverture de l'app : tu n'as plus besoin de revenir sur cette page.

> Projet en phase 0 (prototype). Voir [docs/ANALYSE.md](docs/ANALYSE.md) et les [décisions d'architecture](docs/adr/).

## Stack

Tauri 2 (Rust) · Nuxt 4 en SPA · Tailwind CSS 4 · `@jellyfin/sdk` · hls.js

## Développement

Prérequis : Node 22+, pnpm, Rust stable.

```bash
pnpm install
cp .env.example .env   # optionnel : pré-remplit l'adresse du serveur
pnpm tauri dev
```

Vérifications :

```bash
pnpm test && pnpm typecheck && (cd src-tauri && cargo test && cargo clippy)
```

Tests d'écrans (parcours essentiels sur le build de production, Tauri et Jellyfin simulés) :

```bash
pnpm generate && pnpm test:e2e
```

Avant chaque publication : [docs/verification-publication.md](docs/verification-publication.md).

## Installeurs

Les installeurs macOS (`.dmg`) et Windows (`.exe`) sont sur la page [Releases](https://github.com/virgill-e/Vellyfin/releases). Ils ne sont pas signés par Apple ni Microsoft : voir [Installer Vellyfin](#installer-vellyfin-pas-à-pas). Une fois installée, l'app se met à jour automatiquement ([ADR-003](docs/adr/003-mise-a-jour.md)).

Publier une version : mettre à jour `version` dans `src-tauri/tauri.conf.json` et `src-tauri/Cargo.toml`, pousser le tag `vX.Y.Z` correspondant, puis publier le brouillon de Release créé par le workflow **Build**.

## Licence

MIT.
