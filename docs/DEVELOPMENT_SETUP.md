# 🚀 Guide de Configuration pour le Développement

## 📋 Prérequis

- **Node.js** 18+ 
- **npm** ou **yarn**
- **Git** pour la gestion de version
- **VS Code** (recommandé) avec extensions TypeScript

## 🛠️ Installation

### 1. Cloner le projet
```bash
git clone <repository-url>
cd AeroGuard
```

### 2. Installer les dépendances
```bash
npm install
```

### 3. Configuration de l'environnement
```bash
cp env.example .env
```

### 4. Remplir les variables d'environnement
```env
# AI Analysis - Hugging Face API
HUGGING_FACE_API_KEY=your_hugging_face_api_key_here

# WhatsApp Notifications - Twilio API
TWILIO_ACCOUNT_SID=your_twilio_account_sid_here
TWILIO_AUTH_TOKEN=your_twilio_auth_token_here
TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886
TECHNICIAN_WHATSAPP_NUMBERS=+33612345678,+33687654321

# Server Configuration
PORT=5000
NODE_ENV=development
```

## 🔧 Scripts Disponibles

### Développement
```bash
# Démarrer en mode développement (client + serveur)
npm run dev

# Démarrer uniquement le client
npm run dev:client

# Démarrer uniquement le serveur
npm run dev:server
```

### Build et Production
```bash
# Build de production
npm run build

# Démarrer en production
npm start

# Build du client uniquement
npm run build:client

# Build du serveur uniquement
npm run build:server
```

### Tests et Linting
```bash
# Linting TypeScript
npm run lint

# Vérification des types
npm run type-check

# Tests (à implémenter)
npm test
```

## 🏗️ Structure de Développement

### Frontend (client/)
- **React 18** avec TypeScript strict
- **Tailwind CSS** pour le styling
- **Radix UI** pour les composants accessibles
- **Vite** pour le build et HMR

### Backend (server/)
- **Node.js** avec TypeScript
- **Express** pour l'API REST
- **WebSocket** pour le temps réel
- **Services modulaires** pour chaque fonctionnalité

### Code Partagé (shared/)
- **Types TypeScript** communs
- **Schémas de validation** (Zod)
- **Utilitaires** partagés

## 🔍 Débogage

### Frontend
- **React DevTools** dans le navigateur
- **Console** du navigateur pour les logs
- **Network** tab pour les appels API

### Backend
- **Console** du terminal pour les logs serveur
- **Postman/Insomnia** pour tester l'API
- **Debugger** Node.js avec VS Code

## 📱 PWA et Icons

### Génération des icônes
```bash
node scripts/generate-icons.js
```

### Configuration PWA
- **Service Worker** : `client/public/sw.js`
- **Manifest** : `client/public/manifest.json`
- **Icons** : Générés automatiquement dans `client/public/`

## 🔌 API et Tests

### Endpoints principaux
- **Base URL** : `http://localhost:5000`
- **API Docs** : Voir `README.md` pour la liste complète
- **Tests** : Utiliser `scripts/test-api.js` pour tester

### WebSocket
- **URL** : `ws://localhost:5000`
- **Events** : `equipment_update`, `alert_new`, `ai_analysis`

## 🎨 UI/UX Guidelines

### Design System
- **Couleurs** : Palette Tailwind personnalisée
- **Typographie** : Inter comme police principale
- **Espacement** : Système 4px (0.25rem)
- **Breakpoints** : Mobile-first responsive

### Composants
- **shadcn/ui** pour les composants de base
- **Composants métier** personnalisés
- **Accessibilité** conforme WCAG 2.1

## 🚨 Gestion des Erreurs

### Frontend
- **Error Boundaries** pour capturer les erreurs React
- **Toast notifications** pour les erreurs utilisateur
- **Logs** dans la console pour le débogage

### Backend
- **Middleware** de gestion d'erreurs global
- **Validation** des entrées avec Zod
- **Logs structurés** avec emojis pour la lisibilité

## 📊 Monitoring et Performance

### Métriques
- **Bundle size** avec Vite
- **Performance** avec Lighthouse
- **Accessibilité** avec axe-core

### Optimisations
- **Code splitting** automatique avec Vite
- **Lazy loading** des composants
- **Tree shaking** pour réduire la taille

## 🔒 Sécurité

### Bonnes pratiques
- **Validation** des entrées côté serveur
- **Sanitisation** des données
- **Headers** de sécurité
- **Rate limiting** pour les API

### Variables d'environnement
- **Jamais** commiter les clés API
- **Utiliser** `.env.local` pour les secrets locaux
- **Vérifier** que `.env` est dans `.gitignore`

## 🚀 Déploiement

### Préparation
```bash
# Build de production
npm run build

# Vérifier les variables d'environnement
npm run env:check

# Tests de production
npm run test:prod
```

### Environnements
- **Development** : `localhost:5000`
- **Staging** : À configurer
- **Production** : À configurer

## 📚 Ressources Utiles

- **Documentation React** : https://react.dev/
- **Tailwind CSS** : https://tailwindcss.com/docs
- **Radix UI** : https://www.radix-ui.com/
- **TypeScript** : https://www.typescriptlang.org/docs/
- **Vite** : https://vitejs.dev/guide/
