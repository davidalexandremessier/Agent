# Dashboard Meta Ads Multi-Clients — Courtier Growth

Application web de monitoring des campagnes Meta Ads pour plusieurs clients, avec système d'alertes intelligent.

## Stack technique

- **Frontend**: React 19 + TypeScript
- **Styling**: Tailwind CSS v4
- **Build**: Vite
- **Graphiques**: Recharts
- **Export PDF**: jsPDF + html2canvas
- **Notifications**: React-Toastify
- **État**: React Context + useReducer
- **Stockage**: localStorage (données clients, notifications, cache API)

## Fonctionnalités

- **Vue d'ensemble multi-clients**: Toutes les performances en un coup d'œil
- **Dashboard client individuel**: Métriques détaillées + graphiques
- **Système d'alertes automatique**: CPL, CPM, taux de conversion, budget, etc.
- **Centre de notifications**: Panneau latéral avec filtres et actions
- **Export PDF brandé**: Rapport complet avec recommandations
- **Polling automatique**: Vérification selon fréquence configurée par client
- **Templates de seuils**: Immobilier, B2B, E-commerce, etc.

## Installation

```bash
# Cloner le dépôt
git clone <url>
cd meta-ads-dashboard

# Installer les dépendances
npm install

# Copier le fichier d'environnement
cp .env.example .env.local
# Remplissez vos valeurs dans .env.local

# Démarrer le serveur de développement
npm run dev
```

## Configuration Meta API

### Obtenir un Access Token

1. Rendez-vous sur [developers.facebook.com](https://developers.facebook.com)
2. Créez une nouvelle application (type: Business)
3. Ajoutez le produit "Marketing API"
4. Accordez les permissions:
   - `ads_read` — lecture des données de campagnes
   - `ads_management` — gestion des campagnes
5. Générez un token via l'[Explorateur Meta](https://developers.facebook.com/tools/explorer)
6. Entrez le token dans Paramètres (icône engrenage) dans l'application

### ID du compte publicitaire

Format: `act_XXXXXXXXXX`

Trouvez-le dans Business Manager → Paramètres → Comptes publicitaires.

## Architecture du code

```
src/
├── types/           # Types TypeScript (Client, Notification, etc.)
├── services/
│   ├── metaAPI.ts   # Appels à l'API Meta Marketing
│   └── alertService.ts  # Détection des alertes
├── context/
│   └── AppContext.tsx    # État global (clients, notifications, cache)
├── utils/
│   ├── formatters.ts    # Formatage (monnaie, dates, %)
│   ├── storage.ts       # Persistance localStorage
│   └── thresholdTemplates.ts  # Templates de seuils
└── components/
    ├── Layout/      # Header
    ├── Dashboard/   # OverviewDashboard, ClientDashboard, MetricCard, etc.
    ├── Clients/     # ClientForm
    ├── Alerts/      # AlertBanner, AlertConfigModal
    ├── Notifications/ # NotificationPanel
    ├── Export/      # PDFExport
    └── Auth/        # SettingsModal
```

## Alertes supportées

| Type | Priorité | Déclencheur |
|------|----------|-------------|
| CPL élevé | CRITIQUE / ATTENTION | CPL > seuil défini |
| CPM élevé | ATTENTION | CPM > seuil défini |
| Pic CPM | ATTENTION | CPM augmente +30% vs période précédente |
| Conversion faible | ATTENTION | Taux < seuil minimum |
| CTR en chute | ATTENTION | CTR baisse >40% vs période précédente |
| Budget épuisé | CRITIQUE | Dépenses ≥ budget quotidien |
| Budget à 80% | ATTENTION | Dépenses ≥ 80% du budget |
| Pic de dépenses | ATTENTION | Dépenses 2x la normale |
| Performance exceptionnelle | INFO | Leads +50% vs période précédente |

## Configuration des seuils

Chaque client peut avoir des seuils personnalisés. Templates disponibles:

- **Immobilier**: CPL $20, CPM $30, Conv. 12%
- **Services B2B**: CPL $15, CPM $25, Conv. 15%
- **Commerce en ligne**: CPL $10, CPM $20, Conv. 18%
- **Santé**: CPL $25, CPM $35, Conv. 10%
- **Finance**: CPL $30, CPM $40, Conv. 8%
- **Éducation**: CPL $12, CPM $22, Conv. 20%

## Raccourcis clavier

- `1`–`9`: Changer de client rapidement
- `R`: Rafraîchir les données (via le bouton)

## Variables d'environnement

```
VITE_META_ACCESS_TOKEN=  # Token Meta (optionnel, configurable dans l'app)
VITE_META_APP_ID=        # App ID Meta (optionnel)
```

## Phase 2 (roadmap)

- Notifications email/SMS pour alertes critiques
- Base de données (Supabase) pour historique
- Comparaison inter-clients (benchmarking)
- Recommandations IA automatiques
- Multi-utilisateurs avec permissions
- Intégration Slack
- Rapports PDF programmés (lundi matin)
- Pause automatique si CPL > 2x seuil

## Développé par

Courtier Growth — Agence de performance publicitaire
