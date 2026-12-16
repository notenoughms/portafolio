# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# deps - dependencias instaladas desde el lockfile, en su propia capa para que
# Docker solo las reinstale cuando cambie package-lock.json
# ---------------------------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------------------------------------------------------------------------
# dev - servidor de Vite con recarga en caliente. El código llega por bind
# mount (ver docker-compose.yml), así que editar en Windows se ve al instante
# ---------------------------------------------------------------------------
FROM node:22-alpine AS dev
WORKDIR /app
ENV NODE_ENV=development
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 5182
# --host 0.0.0.0: sin esto Vite escucha solo dentro del contenedor y el puerto
# publicado no llega a ninguna parte. Mismo puerto dentro y fuera para que el
# websocket de la recarga en caliente no se confunda.
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5182", "--strictPort"]

# ---------------------------------------------------------------------------
# build - bundle de producción
# ---------------------------------------------------------------------------
FROM deps AS build
COPY . .
RUN npm run build

# ---------------------------------------------------------------------------
# prod - solo los estáticos servidos por nginx
# ---------------------------------------------------------------------------
FROM nginx:alpine AS prod
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
