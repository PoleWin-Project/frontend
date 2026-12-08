# Polewin : frontend

App mobile de Polewin, pronostics F1. Expo, React Native, Expo Router, NativeWind, TypeScript.

Ce repo fait partie du projet Polewin. Pour installer tout le projet, voir le
[README du repo PoleWin](https://github.com/PoleWin-Project/PoleWin) et son `setup.sh`.

## Lancer en local

On n'utilise pas Expo Go. L'app tourne dans une **app de dev**, compilée une fois,
puis le code se recharge à chaque sauvegarde.

Prérequis : Node 26. Xcode pour iOS, Mac seulement. Android Studio pour Android.

```bash
cp .env.example .env     # puis renseigner les identifiants Google
npm run ios              # compile et installe l'app de dev sur iOS, une fois
npm run android          # pareil sur Android
npm run dev              # ensuite, au quotidien
```

Le back doit tourner : voir le repo `backend`. Son URL est détectée toute seule,
voir `src/lib/config.ts`.

Si le téléphone ne voit pas le PC, par exemple sur le wifi de l'école :
Android en USB, ou `npm run dev:tunnel`.

## Commandes

```bash
npm run dev                # Metro pour l'app de dev
npm run dev:clear          # pareil, cache vidé
npx tsc --noEmit           # types
npx expo install --check   # versions des paquets Expo
```

Un paquet s'ajoute avec `npx expo install`, jamais `npm install` seul.

## Règles

- [`AGENTS.md`](AGENTS.md) : arborescence, écrans, style, sécurité. Lu par les agents IA.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) : branches, commits, PR.
