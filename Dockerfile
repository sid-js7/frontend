FROM node:22-alpine AS builder

WORKDIR /ui

COPY package*.json ./
RUN npm ci

COPY . .

# Public build-time values (baked into the JS bundle by Vite).
ARG VITE_API_URL
ARG VITE_TELEGRAM_BOT_URL
ARG VITE_SUPPORT_EMAIL

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_TELEGRAM_BOT_URL=$VITE_TELEGRAM_BOT_URL
ENV VITE_SUPPORT_EMAIL=$VITE_SUPPORT_EMAIL

RUN npm run build

# Copies the built site into the shared volume mounted at /output, then exits.
CMD ["sh", "-c", "rm -rf /output/* && cp -r /ui/dist/. /output/"]
