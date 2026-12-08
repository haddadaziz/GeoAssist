# GeoAssist

Plateforme de signalement géolocalisé de pannes et de prise en charge d'interventions terrain par proximité.

## Structure du monorepo

```text
GeoAssist/
├── backend/                  # API REST Express + Mongoose
│   ├── src/
│   │   ├── config/           # Configuration environnement et connexion MongoDB
│   │   ├── controllers/      # Contrôleurs HTTP
│   │   ├── middlewares/      # Middlewares (erreurs, auth, rôles)
│   │   ├── models/           # Modèles Mongoose
│   │   ├── routes/           # Définition des routes API (/api)
│   │   ├── services/         # Logique métier et agrégations
│   │   ├── app.js            # Configuration de l'application Express
│   │   └── server.js         # Point d'entrée serveur
│   ├── tests/                # Tests unitaires (Jest)
│   └── .env.example
├── frontend/                 # Application React (Vite + React Router)
│   ├── src/
│   │   ├── components/       # Composants réutilisables
│   │   ├── context/          # Contextes React
│   │   ├── pages/            # Pages de l'application
│   │   └── services/         # Client HTTP API
│   └── .env.example
└── package.json              # Scripts racine du monorepo
```

## Prérequis

- Node.js >= 20
- npm >= 10
- MongoDB (local ou Atlas)

## Installation et configuration

1. Installer les dépendances (racine, backend et frontend) :

```bash
npm run install:all
```

2. Créer les fichiers d'environnement à partir des modèles :

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Sous PowerShell :

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

3. Adapter `backend/.env` si nécessaire (`MONGO_URI`, `JWT_SECRET`, `PORT`, `CLIENT_URL`).

## Démarrage en local

- Démarrer le backend et le frontend simultanément :

```bash
npm run dev
```

- Démarrer uniquement le backend (`http://localhost:5000/api/health`) :

```bash
npm run dev:backend
```

- Démarrer uniquement le frontend (`http://localhost:5173`) :

```bash
npm run dev:frontend
```

## Tests et build

- Lancer les tests backend :

```bash
npm test
```

- Construire le frontend pour la production :

```bash
npm run build
```

## Conventions de commits

Les commits suivent le format conventionnel avec référence au ticket Jira :

```text
<type>(GEOAS-xx): <description concise>
```

Types usuels : `feat`, `fix`, `docs`, `test`, `chore`, `refactor`.
