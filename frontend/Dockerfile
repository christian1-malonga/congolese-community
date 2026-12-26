# The React site, served by Caddy with automatic HTTPS: used by deploy/compose.yaml.
# The exact version asked by package.json (.npmrc refuses any other).
FROM node:22.17.0-slim AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund
COPY . .
# The address of the site, for Google and for shared links.
ARG SITE_DOMAIN=localhost
RUN sed -i "s#https://neuca31.netlify.app#https://${SITE_DOMAIN}#g" index.html public/robots.txt public/sitemap.xml \
    && NODE_OPTIONS=--max-old-space-size=1536 npm run build

FROM caddy:2-alpine
COPY --from=build /app/dist /srv
