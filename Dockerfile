# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

# Build args for Vite (baked into the bundle at build time)
ARG VITE_APP_MODE=app
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_SUPABASE_PROJECT_ID

ENV VITE_APP_MODE=$VITE_APP_MODE
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY
ENV VITE_SUPABASE_PROJECT_ID=$VITE_SUPABASE_PROJECT_ID

RUN if [ "$VITE_APP_MODE" = "landing" ]; then npm run build:landing; \
    elif [ "$VITE_APP_MODE" = "admin" ]; then npm run build:admin; \
    elif [ "$VITE_APP_MODE" = "full" ]; then npm run build:all; \
    else npm run build:app; fi

# Production stage (single port)
FROM nginx:alpine AS production
ARG APP_DIST_DIR=app
RUN apk add --no-cache curl
COPY --from=builder /app/dist/${APP_DIST_DIR} /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

# Multi-port production stage (landing:3000, app:3001, admin:3002)
FROM nginx:alpine AS multiport
RUN mkdir -p /etc/nginx/snippets
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx/snippets/security-headers.conf /etc/nginx/snippets/
COPY nginx-multiport.conf /etc/nginx/conf.d/default.conf
EXPOSE 3000 3001 3002
CMD ["nginx", "-g", "daemon off;"]

# Development stage
FROM node:20-alpine AS development
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 8080
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
