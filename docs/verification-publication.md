# Vérification avant publication

Une version n'est publiée que si les deux étapes ci-dessous sont validées.

## 1. Automatique (CI)

Le workflow **Build** lance d'abord les tests d'écrans (`e2e/`) : sans eux, aucun installeur n'est produit. Ils tournent aussi à chaque push sur `main` (workflow **CI**).

Ces tests utilisent le build de production, sous Chromium (moteur de Windows) et WebKit (moteur de macOS), avec Tauri et un serveur Jellyfin simulés. Ils couvrent les parcours suivants :

- **Connexion** : adresse du serveur, identifiants, arrivée sur l'accueil.
- **Accueil** : bannière, rangées, une seule carte par série dans « Ajoutés récemment », thème de Noël pendant les fêtes.
- **Fiches** : film et série avec ses épisodes.
- **Lecture** : un épisode se lit et rien ne recouvre la vidéo, hors fêtes et pendant les fêtes. C'est la régression de la 0.6.6.
- **Hors ligne** : serveur injoignable, téléchargements accessibles.

En local :

```bash
pnpm generate && pnpm test:e2e
```

Ce que ces tests ne couvrent pas : le vrai serveur Jellyfin (formats, sous-titres, pistes audio réelles), le rendu exact dans les fenêtres Tauri, l'installation et la mise à jour.

## 2. Manuelle, dans l'app (`pnpm tauri dev`)

À faire sur la version à publier, quel que soit l'écran modifié :

- [ ] L'accueil s'affiche : bannière, « Reprendre la lecture », « Ajoutés récemment ».
- [ ] **Lancer un épisode** : l'image s'affiche, le son aussi, rien ne recouvre la vidéo.
- [ ] Dans le lecteur : avancer de 10 s, changer de piste audio, quitter le lecteur.
- [ ] Ouvrir une fiche de film et une fiche de série.
- [ ] Ouvrir la page Téléchargements.
- [ ] Vérifier l'écran modifié par la version.

Si la version touche au lecteur, aux téléchargements ou au mode hors ligne, tester aussi :

- [ ] Lire un téléchargement avec le Wi-Fi coupé.
- [ ] Reprendre une lecture à la position enregistrée.

## 3. Après publication

- [ ] `latest.json` annonce la nouvelle version.
- [ ] Quitter l'app (⌘ Q), la rouvrir : la mise à jour s'installe, puis lancer un épisode.
