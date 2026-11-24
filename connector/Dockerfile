# DPDP Data Connector — Customer-Side Daemon Dockerfile
FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache openssl

COPY package*.json ./
COPY tsconfig.json ./

RUN npm ci --prefer-offline || npm install

COPY src ./src/

ENV NODE_ENV=production
ENV SAAS_BASE_URL=http://backend:4000
ENV MACHINE_TOKEN=dpdp-connector-token-demo-mumbai-01

CMD ["npx", "tsx", "src/index.ts"]

