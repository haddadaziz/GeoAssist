# GeoAssist

Plateforme de signalement géolocalisé de pannes et de prise en charge d'interventions terrain par proximité.

---

## 1. Architecture du monorepo

```text
GeoAssist/
├── backend/                  # API REST Express + Mongoose
│   ├── src/
│   │   ├── config/           # Variables d'environnement et connexion MongoDB
│   │   ├── controllers/      # Contrôleurs HTTP (auth, secteurs, sites, interventions, techniciens, stats)
│   │   ├── middlewares/      # errorHandler global, validation express-validator, JWT authenticate/authorize, ownership
│   │   ├── models/           # Modèles Mongoose (User, Secteur, Site, Intervention) + sous-schéma GeoJSON Point
│   │   ├── routes/           # Routes API montées sous /api
│   │   ├── seed/             # Jeu de données d'initialisation (2 clients, 2 techniciens, 3 secteurs, 6 sites, 10 interventions)
│   │   ├── services/         # Logique métier, pipelines d'agrégation, prise en charge atomique
│   │   ├── utils/            # AppError, asyncHandler, utilitaire Haversine
│   │   ├── app.js            # Configuration Express (Helmet, CORS, JSON, routes, erreurs)
│   │   └── server.js         # Point d'entrée serveur
│   ├── tests/                # Tests unitaires et recette fonctionnelle (Jest + Supertest + MongoMemoryServer)
│   └── .env.example
├── frontend/                 # Application React (Vite + React Router + Leaflet)
│   ├── src/
│   │   ├── components/       # GeoMap (Leaflet), Layout, ProtectedRoute
│   │   ├── context/          # AuthContext (session JWT)
│   │   ├── pages/            # LoginPage, InterventionDetailPage, espaces Client & Technicien
│   │   └── services/         # Client HTTP API (injection automatique du Bearer JWT)
│   └── .env.example
├── docs/
│   └── uml.md                # Diagrammes UML (classes & cas d'utilisation)
└── package.json              # Scripts racine du monorepo
```

---

## 2. Installation et configuration locale

### Prérequis

- Node.js >= 20
- npm >= 10
- MongoDB (local ou MongoDB Atlas)

### Étapes

1. Installer les dépendances (racine, backend et frontend) :

```bash
npm run install:all
```

2. Créer les fichiers `.env` à partir des modèles :

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Variables principales (`backend/.env`) :
- `PORT` : port de l'API Express (défaut `5000`)
- `MONGO_URI` : URI de connexion MongoDB (ex. `mongodb://localhost:27017/geoassist`)
- `JWT_SECRET` : secret de signature JWT
- `JWT_EXPIRES_IN` : durée de validité du token (ex. `7d`)
- `CLIENT_URL` : origine autorisée CORS (défaut `http://localhost:5173`)

3. Initialiser la base de données avec le jeu de test (`seed`) :

```bash
npm run seed
```

Comptes créés par le seed :
- **Client 1** : `client1@geoassist.fr` / `Client123!`
- **Client 2** : `client2@geoassist.fr` / `Client123!`
- **Technicien 1** : `tech1@geoassist.fr` / `Tech123!` (disponible, position Paris)
- **Technicien 2** : `tech2@geoassist.fr` / `Tech123!` (indisponible, mission active)

4. Démarrer le backend et le frontend simultanément :

```bash
npm run dev
```

- API : `http://localhost:5000/api/health`
- Frontend : `http://localhost:5173`

### Scripts disponibles

- `npm run dev` : lance API + Frontend avec `concurrently`
- `npm run dev:backend` : lance uniquement le backend (`nodemon`)
- `npm run dev:frontend` : lance uniquement le frontend (`vite`)
- `npm run seed` : réinitialise et peuple la base MongoDB
- `npm test` : exécute les tests Jest backend (unitaires + recette fonctionnelle)
- `npm run build` : génère le build de production frontend

---

## 3. Modèles de données

- **`User`** (`backend/src/models/User.js`) : `nom`, `email` (index unique), `motDePasse` (hash bcrypt, `select: false`), `role` (`client` | `technicien`), `disponible` (booléen, `false` par défaut), `position` (GeoJSON `Point`), `positionMiseAJourLe` (`Date`).
- **`Secteur`** (`backend/src/models/Secteur.js`) : `code` (index unique majuscule), `nom`, `description`, `actif` (booléen).
- **`Site`** (`backend/src/models/Site.js`) : `nom`, `adresse`, `client` (ref `User`), `secteur` (ref `Secteur`), `location` (GeoJSON `Point`, index `2dsphere`). Le secteur et le point sont figés dès le premier signalement sur le site (`409` en cas de tentative de modification).
- **`Intervention`** (`backend/src/models/Intervention.js`) : `titre`, `description`, `site`, `secteur`, `client`, `technicien`, `location` (copie du point du site, index **`2dsphere` obligatoire**), `statut` (`À prendre en charge`, `Affectée`, `En cours`, `Terminée`), dates `affecteeLe`, `demarreeLe`, `clotureeLe`, tableaux embarqués `historique` et `notes` (1 à 1000 caractères). Un index unique partiel (`uniq_active_mission_per_technicien`) garantit qu'un technicien ne peut détenir qu'une seule mission active (`Affectée` ou `En cours`).

---

## 4. Endpoints API (`/api`)

| Méthode | Route | Rôle | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Vérification de disponibilité de l'API |
| `POST` | `/api/auth/login` | Public | Connexion email/mot de passe, retourne JWT + profil |
| `GET` | `/api/auth/me` | Authentifié | Profil de l'utilisateur connecté |
| `GET` | `/api/secteurs` | Authentifié | Liste des secteurs (filtre optionnel `?actif=true\|false`) |
| `GET` | `/api/sites` | Client | Liste des sites du client connecté |
| `POST` | `/api/sites` | Client | Création d'un site géolocalisé sur un secteur actif (`201`) |
| `PATCH` | `/api/sites/:id` | Client | Modification du site (point/secteur figés après 1er signalement → `409`) |
| `POST` | `/api/interventions` | Client | Signalement de panne sur un site autorisé en secteur actif (`201`) |
| `GET` | `/api/interventions` | Client / Tech | Liste des signalements client (filtres `statut`, `secteur`) ou missions du technicien |
| `GET` | `/api/interventions/proches` | Technicien | Recherche géospatiale `$geoNear` (`?rayonKm=0.1..50`, max 5 résultats) |
| `GET` | `/api/interventions/:id` | Participant | Détail complet (site, statut, historique, notes) |
| `PATCH` | `/api/interventions/:id/prise-en-charge` | Technicien | Prise en charge atomique anti-concurrence (`200` ou `409`) |
| `PATCH` | `/api/interventions/:id/statut` | Technicien | Transition `Affectée → En cours → Terminée` (`409` si invalide) |
| `POST` | `/api/interventions/:id/notes` | Participant | Ajout d'une note (1–1000 car., refusée après clôture `409`) (`201`) |
| `PATCH` | `/api/techniciens/me/position` | Technicien | Enregistrement du point GeoJSON et de l'horodatage |
| `PATCH` | `/api/techniciens/me/disponibilite` | Technicien | Mise à jour du statut de disponibilité |
| `GET` | `/api/statistiques/secteurs` | Client | Indicateurs par secteur (filtres optionnels `dateDebut`, `dateFin`) |

---

## 5. GeoJSON, index `2dsphere` et agrégations MongoDB

### GeoJSON & Index `2dsphere`

Toutes les coordonnées sont stockées au format GeoJSON `Point` : `{ type: "Point", coordinates: [longitude, latitude] }` avec validation stricte des bornes (`longitude ∈ [-180, 180]`, `latitude ∈ [-90, 90]`).  
L'index `2dsphere` sur `Intervention.location` permet à MongoDB d'exécuter des calculs sphériques terrestres exacts en mètres via `$geoNear`.

### Agrégation 1 : Recherche de proximité (`$geoNear`)

Implémentée dans `backend/src/services/interventionService.js` (`buildProximityPipeline`) :
1. **`$geoNear`** en première étape (obligatoire dans MongoDB) : calcule `distanceMetres` depuis la position du technicien avec `spherical: true`, `maxDistance: rayonKm * 1000` et `query: { statut: "À prendre en charge" }`. Les résultats sont nativement triés par distance croissante.
2. **`$limit: 5`** : borne la réponse aux 5 demandes les plus proches.
3. **`$lookup` + `$unwind`** sur `sites` et `secteurs` pour récupérer le nom du site et les informations du secteur.
4. **`$project`** : expose uniquement `id`, `titre`, `nomDuSite`, `secteur`, `distanceKm` (arrondie en km) et `location`.

### Agrégation 2 : Indicateurs client par secteur

Implémentée dans `backend/src/services/statistiqueService.js` (`buildClientStatsPipeline`) :
1. **`$match`** : isole les interventions du client connecté (`client: ObjectId`) et applique éventuellement l'intervalle `createdAt` (`dateDebut` / `dateFin`).
2. **`$group`** par `$secteur` : calcule `total`, `terminees` et `delaiMoyenMinutes` via `$avg` sur `(clotureeLe - createdAt) / 60000` uniquement pour les interventions `Terminée` (les autres renvoient `null`, ignorées par `$avg` ; si aucune clôture, la moyenne reste `null`).
3. **`$lookup` + `$unwind`** sur `secteurs` : permet d'inclure les secteurs devenus inactifs s'ils ont eu des interventions sur la période.
4. **`$project` + `$sort`** : formate `code`, `nom`, `actif`, `total`, `terminees`, `delaiMoyenMinutes`.

---

## 6. Dépendances externes et leur rôle

### Backend
- **`express`** : framework HTTP et routage REST
- **`mongoose`** : ODM MongoDB, validation des schémas et gestion des index (`2dsphere`, uniques, partiels)
- **`bcryptjs`** : hachage sécurisé des mots de passe
- **`jsonwebtoken`** : signature et vérification des jetons JWT
- **`express-validator`** : validation déclarative des payloads et paramètres HTTP
- **`cors` & `helmet`** : contrôle CORS et en-têtes de sécurité HTTP
- **`dotenv`** : chargement de la configuration `.env`
- **`jest`, `supertest`, `mongodb-memory-server`** : tests unitaires et recette fonctionnelle sur instance MongoDB réelle en mémoire

### Frontend
- **`react` & `react-dom`** : interface utilisateur par composants
- **`react-router-dom`** : routage SPA et garde par rôle (`ProtectedRoute`)
- **`leaflet`** : cartographie interactive OpenStreetMap (sélection de point, marqueurs, distances, cercle de rayon)
- **`vite`** : serveur de développement rapide et bundler de production

---

## 7. Conventions de commits

```text
<type>(GEOAS-xx): <description concise>
```

Types usuels : `feat`, `fix`, `docs`, `test`, `chore`, `refactor`.
