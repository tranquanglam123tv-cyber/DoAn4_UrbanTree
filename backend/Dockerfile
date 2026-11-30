FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY src ./src
COPY migrations ./migrations

EXPOSE 5001

USER node

CMD ["node", "src/server.js"]
