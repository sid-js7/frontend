FROM node:22-alpine AS builder

WORKDIR /ui

COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

COPY . .

ARG VITE_API_URL
ARG VITE_TELEGRAM_BOT_URL
ARG VITE_SUPPORT_EMAIL
ARG VITE_IMAGE_BASE_URL

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_TELEGRAM_BOT_URL=$VITE_TELEGRAM_BOT_URL
ENV VITE_SUPPORT_EMAIL=$VITE_SUPPORT_EMAIL
ENV VITE_IMAGE_BASE_URL=$VITE_IMAGE_BASE_URL
ENV NODE_OPTIONS="--max-old-space-size=1536"

RUN npm run build

FROM alpine:3.20 AS exporter
WORKDIR /ui
COPY --from=builder /ui/dist ./dist
VOLUME ["/output"]
CMD ["sh", "-c", "rm -rf /output/* /output/.[!.]* && cp -a /ui/dist/. /output/"]
