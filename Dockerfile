# ==============================================================================
# Stage 1 : Build du frontend React + Vite
# ==============================================================================
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

# URL du dépôt GitHub (injectée au build pour le lien vers le commit dans StatusBanner)
ARG VITE_GITHUB_REPO_URL=""
ENV VITE_GITHUB_REPO_URL=${VITE_GITHUB_REPO_URL}

# Installation déterministe des dépendances frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

# Copie du code source et génération du bundle statique (dist/)
COPY frontend/ ./
RUN npm run build

# ==============================================================================
# Stage 2 : Image de production légère (Backend Express + Frontend statique)
# ==============================================================================
FROM node:20-alpine AS production

WORKDIR /app/backend

# Métadonnées de traçabilité injectées au moment du build CI
ARG GIT_SHA=unknown
ARG APP_VERSION=unknown
ARG BUILD_TIME=unknown

ENV NODE_ENV=production \
    PORT=3000 \
    GIT_SHA=${GIT_SHA} \
    APP_VERSION=${APP_VERSION} \
    BUILD_TIME=${BUILD_TIME}

# Installation uniquement des dépendances de production du backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev

# Copie du code backend et du build frontend servi par Express dans ./public
COPY backend/src ./src
COPY --from=frontend-builder /app/frontend/dist ./public

# Attribution des droits à l'utilisateur non-root intégré à l'image node:alpine
RUN chown -R node:node /app
USER node

EXPOSE 3000

# Vérification de santé native via fetch (Node 20), sans curl supplémentaire
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/server.js"]
