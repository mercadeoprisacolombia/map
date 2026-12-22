FROM node:22-slim AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production DATA_DIR=/datos
COPY --from=base --chown=node:node /app ./
RUN mkdir /datos && chown node:node /datos
USER node
VOLUME /datos
EXPOSE 3000
CMD ["npm", "start"]
