FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
# APIFY_TOKEN is read at call time; listing tools works without it.
ENTRYPOINT ["node", "src/index.js"]
