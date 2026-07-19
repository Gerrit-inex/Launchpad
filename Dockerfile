# Launchpad — Produktions-Image
# node:22-slim (Debian) statt Alpine: garantierte Prebuilds für better-sqlite3
FROM node:22-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=builder /app ./
# SQLite-Datenbank liegt in einem Volume (siehe docker-compose.yml)
VOLUME ["/app/data"]
EXPOSE 3000
CMD ["npm", "run", "start"]
