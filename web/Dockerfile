FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV SHARED_DIR=/shared
ENV RPC_URL=http://chain:8545
ENV NEXT_PUBLIC_APP_URL=http://localhost:3000

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
