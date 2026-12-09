# Diagrammes UML — GeoAssist (GEOAS-37)

## 1. Diagramme de classes (Modèle métier)

```mermaid
classDiagram
  class User {
    +ObjectId _id
    +String nom
    +String email
    +String motDePasse
    +String role
    +Boolean disponible
    +GeoPoint position
    +Date positionMiseAJourLe
  }

  class Secteur {
    +ObjectId _id
    +String code
    +String nom
    +String description
    +Boolean actif
  }

  class Site {
    +ObjectId _id
    +String nom
    +String adresse
    +GeoPoint location
  }

  class Intervention {
    +ObjectId _id
    +String titre
    +String description
    +GeoPoint location
    +String statut
    +Date affecteeLe
    +Date demarreeLe
    +Date clotureeLe
    +Date createdAt
  }

  class HistoriqueEntry {
    +String statut
    +ObjectId acteur
    +String role
    +Date date
    +String commentaire
  }

  class Note {
    +String texte
    +ObjectId auteur
    +String role
    +Date date
  }

  class GeoPoint {
    +String type
    +Number[2] coordinates
  }

  User "1" --> "0..*" Site : possede
  Secteur "1" --> "0..*" Site : regroupe
  Site "1" --> "0..*" Intervention : concerne
  User "1" --> "0..*" Intervention : signale
  User "0..1" --> "0..*" Intervention : prend_en_charge
  Intervention *-- "1..*" HistoriqueEntry : trace
  Intervention *-- "0..*" Note : contient
  Site *-- "1" GeoPoint : location
  Intervention *-- "1" GeoPoint : location
  User *-- "0..1" GeoPoint : position
```

## 2. Cas d'utilisation & cycle de vie

```mermaid
flowchart LR
  subgraph Client
    C1["Se connecter (US01)"]
    C2["Consulter secteurs actifs et sites (US02)"]
    C3["Créer / modifier un site sur carte (US03, US04)"]
    C4["Signaler une panne (US05)"]
    C5["Filtrer mes signalements et consulter journal (US06, US12)"]
    C6["Ajouter une note (US11)"]
    C7["Consulter indicateurs par secteur (US13)"]
  end

  subgraph Technicien
    T1["Se connecter (US01)"]
    T2["Enregistrer position et disponibilité (US07)"]
    T3["Rechercher demandes proches 0.1-50 km (US08)"]
    T4["Prendre en charge atomiquement (US09)"]
    T5["Démarrer puis clôturer ma mission (US10)"]
    T6["Ajouter une note terrain (US11)"]
  end
```

## 3. Machine à états d'une intervention

```mermaid
stateDiagram-v2
  [*] --> APreciser: Signalement client (POST /interventions)
  state "À prendre en charge" as APreciser
  APreciser --> Affectee: Prise en charge atomique (PATCH /prise-en-charge)
  state "Affectée" as Affectee
  Affectee --> EnCours: Démarrage technicien (PATCH /statut)
  state "En cours" as EnCours
  EnCours --> Terminee: Clôture technicien (PATCH /statut)
  state "Terminée" as Terminee
  Terminee --> [*]
```
