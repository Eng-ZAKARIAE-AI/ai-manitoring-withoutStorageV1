# 🗄️ Configuration PostgreSQL avec Drizzle ORM

Ce guide vous explique comment configurer et utiliser PostgreSQL avec Drizzle ORM dans AeroGuard.

## 📋 Prérequis

- Node.js 18+
- PostgreSQL 15+
- npm ou yarn

## 🚀 Installation Rapide

### 1. Installer les dépendances

```bash
npm install
```

### 2. Configurer l'environnement

Copiez le fichier d'exemple et configurez vos variables :

```bash
cp env.example .env
```

Éditez le fichier `.env` et configurez :

```env
DATABASE_URL=postgresql://aeroguard_user:aeroguard_password@localhost:5432/aeroguard_db
```

### 3. Démarrer PostgreSQL

#### Option A : Docker (Recommandé)

```bash
# Démarrer PostgreSQL avec Docker Compose
docker-compose up postgres -d

# Vérifier que PostgreSQL est démarré
docker-compose ps
```

#### Option B : Installation locale

```bash
# Ubuntu/Debian
sudo apt-get install postgresql postgresql-contrib

# macOS avec Homebrew
brew install postgresql
brew services start postgresql

# Windows
# Téléchargez et installez depuis https://www.postgresql.org/download/windows/
```

### 4. Configurer la base de données

```bash
# Créer la base de données et l'utilisateur
createdb aeroguard_db
psql -d aeroguard_db -c "CREATE USER aeroguard_user WITH PASSWORD 'aeroguard_password';"
psql -d aeroguard_db -c "GRANT ALL PRIVILEGES ON DATABASE aeroguard_db TO aeroguard_user;"
```

### 5. Exécuter les migrations et le seeding

```bash
# Configuration complète de la base de données
npm run db:setup

# Ou étape par étape :
npm run db:generate  # Générer les migrations
npm run db:migrate   # Exécuter les migrations
npm run db:seed      # Peupler la base de données
```

## 🧪 Tests

### Tester la connexion PostgreSQL

```bash
npm run db:test
```

### Démarrer l'application

```bash
npm run dev
```

### Interface de gestion de base de données

```bash
npm run db:studio
```

## 📊 Structure de la Base de Données

### Tables

- **equipment** : Équipements de l'aéroport
- **alerts** : Alertes et incidents
- **system_stats** : Statistiques système
- **users** : Utilisateurs et techniciens

### Relations

- `alerts.equipment_id` → `equipment.id` (Foreign Key)

## 🔧 Commandes Disponibles

| Commande | Description |
|----------|-------------|
| `npm run db:generate` | Générer les migrations Drizzle |
| `npm run db:migrate` | Exécuter les migrations |
| `npm run db:seed` | Peupler la base de données |
| `npm run db:setup` | Configuration complète |
| `npm run db:test` | Tester la connexion |
| `npm run db:reset` | Réinitialiser la base |
| `npm run db:studio` | Interface de gestion |

## 🐳 Docker

### Démarrer avec Docker Compose

```bash
# Démarrer tous les services
docker-compose up -d

# Démarrer seulement PostgreSQL
docker-compose up postgres -d

# Voir les logs
docker-compose logs -f

# Arrêter les services
docker-compose down
```

### Variables d'environnement Docker

```env
DATABASE_URL=postgresql://aeroguard_user:aeroguard_password@postgres:5432/aeroguard_db
```

## 🔍 Dépannage

### Erreur de connexion

```bash
# Vérifier que PostgreSQL est démarré
pg_isready -h localhost -p 5432

# Vérifier les logs PostgreSQL
docker-compose logs postgres
```

### Erreur de permissions

```sql
-- Se connecter en tant qu'administrateur PostgreSQL
psql -U postgres -d aeroguard_db

-- Accorder les permissions
GRANT ALL PRIVILEGES ON DATABASE aeroguard_db TO aeroguard_user;
GRANT ALL PRIVILEGES ON SCHEMA public TO aeroguard_user;
```

### Réinitialiser la base de données

```bash
# Supprimer et recréer la base
docker-compose down -v
docker-compose up postgres -d
npm run db:setup
```

## 📈 Performance

### Configuration recommandée

```env
# Pool de connexions
DB_POOL_MIN=2
DB_POOL_MAX=10
DB_POOL_IDLE_TIMEOUT_MS=30000

# SSL (production)
DB_SSL=true
```

### Index recommandés

```sql
-- Index pour les requêtes fréquentes
CREATE INDEX idx_equipment_area ON equipment(area);
CREATE INDEX idx_equipment_status ON equipment(status);
CREATE INDEX idx_alerts_timestamp ON alerts(timestamp);
CREATE INDEX idx_alerts_level ON alerts(level);
CREATE INDEX idx_alerts_resolved ON alerts(resolved);
```

## 🔒 Sécurité

### Configuration de production

1. **Changer les mots de passe par défaut**
2. **Activer SSL/TLS**
3. **Configurer un firewall**
4. **Utiliser des variables d'environnement sécurisées**

```env
# Production
DATABASE_URL=postgresql://user:secure_password@host:5432/db?sslmode=require
DB_SSL=true
```

## 📚 Ressources

- [Documentation Drizzle ORM](https://orm.drizzle.team/)
- [Documentation PostgreSQL](https://www.postgresql.org/docs/)
- [Docker PostgreSQL](https://hub.docker.com/_/postgres)
