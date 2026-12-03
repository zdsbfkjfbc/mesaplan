# syntax=docker/dockerfile:1
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json engine.js engine.test.js ./
RUN npm test
COPY index.html app.js manifest.json icon.svg frango-acebolado.webp sw.js ./
COPY fotos/ ./fotos/
RUN node --check app.js && node --check sw.js && \
    mkdir -p /app/dist && \
    cp index.html app.js engine.js manifest.json icon.svg frango-acebolado.webp sw.js /app/dist/ && \
    cp -r fotos /app/dist/

FROM nginx:stable-alpine AS runtime
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
