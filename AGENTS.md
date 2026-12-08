# Frontend Polewin : règles pour les agents IA

App mobile de Polewin, pronostics F1. Expo, React Native, Expo Router, NativeWind, TypeScript.
Ce fichier est lu automatiquement par Claude Code et Codex. `CLAUDE.md` le charge.

Le bloc des règles communes est le même dans tous les repos Polewin.
Ne le modifie pas ici : sa source est le repo `.github` de l'organisation.

<!-- regles-communes:debut -->
## Règles communes Polewin

### Contrôle humain
- Propose d'abord, attends un « ok », puis agis. Une étape à la fois.
- Jamais de mode auto-accept ni de `--dangerously-skip-permissions`.
- Respecte le cadrage d'architecture. Un écart se discute avant d'être codé.

### Toute demande qui modifie le code
Peu importe la formulation : « fais le ticket 89 », « ajoute un bouton pour
quitter l'écurie », « la page des pronos plante », « change la couleur du header ».
Dès que la demande demande de modifier du code, suis ce déroulé complet.
Une question ou une explication n'est pas concernée : réponds simplement.

1. Retrouve la carte Trello.
   - Le dev donne un numéro ou un titre : lis cette carte.
   - Sinon, cherche la carte qui correspond à la demande et propose-la au dev.
   - Aucune carte ne correspond : propose d'en créer une avant de coder.
   🛑 Attends que le dev confirme la carte.
2. Lis le code concerné. Propose un plan découpé en tâches. 🛑 Attends l'ok.
3. Crée la branche depuis `develop` à jour : `feature/us-89-titre-court`,
   ou `fix/…` pour un bug.
4. Code tâche par tâche, en suivant les règles de ce fichier. 🛑 Ok à chaque tâche.
5. Écris ou complète les tests. Lance-les, avec le lint et les types.
6. Vérifie la sécurité du diff : secrets, données perso, failles.
7. Mets à jour la doc touchée : `swagger.yaml`, README, `contracts`.
8. Propose le commit, puis la PR vers `develop` avec le modèle. 🛑 Ok avant push.
9. Vérifie chaque critère d'acceptation de la carte, un par un.

Si une étape échoue, arrête-toi et explique. Ne saute jamais une étape.
Même un petit changement suit ce déroulé : il sera juste plus court.

### Sécurité
- Ne lis jamais : `.env`, `.env.*` sauf `.env.example`, `*.pem`, `*.key`, `*.p8`, `*.p12`, `.infisical.json`.
- Aucun secret dans le code, les logs, les tests ou les messages de commit.
- Aucune donnée réelle de joueur dans les prompts, les tests ou les seeds.

### Git
- Branches : `feature/*`, `fix/*`, `chore/*` depuis `develop`. `hotfix/*` depuis `main`.
- Commits : Conventional Commits, en français. `feat(scope): description`.
- Interdit : push sur `main` ou `develop`, `push --force`, `reset --hard`, merger une PR.
- Une PR = un sujet. Elle passe la CI avant relecture.

### Code
- TypeScript strict. Pas de `any` sans commentaire qui le justifie.
- Pas de nouveau dossier racine ni de nouvelle dépendance sans accord en PR.
- Node 26, version lue dans `.nvmrc`.

### Prod
- Ne touche jamais à la prod ni à sa base. Le déploiement passe par la CI.
<!-- regles-communes:fin -->

## Règles du front

### Cible et transition
Le cadrage du 07/12/2026 fixe la cible. Le code migre carte par carte.
- Une brique cible pas encore installée : suis le code existant. Ne l'installe
  jamais au milieu d'un autre ticket.
- Ne refais pas du code hors du périmètre de la carte.
- Exception, le rangement : le code neuf va directement dans
  `src/features/<domaine>/`. US-82 déplace seulement l'existant.

| Sujet | Aujourd'hui | Cible | Carte |
|---|---|---|---|
| Appels API | `fetch` dans `src/lib/api/` | `src/lib/api-client.ts` et TanStack Query | US-57 |
| Rangement | `src/components/<domaine>/` | `src/features/<domaine>/` | US-82 |
| Auth | `AuthContext`, AsyncStorage | Better Auth, SecureStore | US-41 |
| Temps réel | `WebSocket` natif | Socket.io | US-58 |
| Logs | `console.*` | logger de `src/lib`, erreurs vers Sentry | US-56 |
| Thème | couleurs en dur | tokens, clair et sombre | US-85 |
| Listes et images | `FlatList`, `ScrollView`, `Image` | FlashList, `expo-image` | US-60 |
| Textes | en dur | i18next | — |
| Formulaires | états à la main | react-hook-form et Zod | — |
| Tests | aucun | Jest, RNTL, MSW | US-25 |

Quand une migration est finie, sa ligne sort de ce tableau.

### Arborescence
- `app/` : routes Expo Router seulement. Un fichier de route assemble des
  composants, il ne contient ni logique ni appel API
- `src/features/<domaine>/` : `components/`, `hooks/`, `api.ts`
- `src/components/ui/` : composants génériques, sans métier
- `src/lib/` : config, client API, utils
- `src/providers/` : auth, query, socket
- `assets/` à la racine

Aucun autre dossier. `ios/` et `android/` sont générés : jamais modifiés ni commités.

### Écrans et composants
- Un écran n'appelle jamais `fetch` : il passe par une fonction ou un hook de sa feature
- Un fichier dépasse 300 lignes : découpe-le en composants de la feature
- Chaque écran gère ses 4 états : chargement, vide, erreur, hors ligne
- Mode invité : consultation ouverte. Toute action réservée passe par
  `useRequireAuth()`, jamais par un mur de connexion

### Style
- Classes NativeWind. Aucune nouvelle couleur ni taille en dur
- Clair et sombre, selon le réglage du téléphone
- Accessibilité : libellé lecteur d'écran, zone tactile de 44 px minimum

### Données et sécurité
- Variables lues seulement dans `src/lib/config.ts`
- Rien de secret dans une variable `EXPO_PUBLIC_` : elle est lisible dans l'app.
  Une clé d'API passe par le back
- Jamais de jeton ni de session dans AsyncStorage
- Aucun nouveau `console.log` dans le code commité

### Expo
- Paquets ajoutés avec `npx expo install`, jamais `npm install` seul
- `npx expo install --check` doit rester propre
- Un changement natif impose de recompiler l'app de dev : préviens le dev

### Tests
- Chaque PR teste ce qu'elle ajoute, du point de vue de l'utilisateur

### Commandes
```bash
npm run dev              # Metro pour l'app de dev
npm run ios              # compile et lance sur iOS, Mac seulement
npm run android          # compile et lance sur Android
npx tsc --noEmit         # types
npx expo install --check # versions des paquets Expo
```
