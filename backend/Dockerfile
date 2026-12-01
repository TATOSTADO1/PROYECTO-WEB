FROM node:22-bookworm-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY src ./src
COPY services ./services

EXPOSE 3000
CMD ["npm", "run", "start"]
