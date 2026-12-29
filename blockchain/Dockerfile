FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx hardhat build

ENV SHARED_DIR=/shared
ENV RPC_URL=http://127.0.0.1:8545

EXPOSE 8545

CMD ["node", "docker-entrypoint.mjs"]
