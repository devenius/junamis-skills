FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

FROM node:22-alpine

WORKDIR /app

COPY --from=builder /app .

ENV NODE_ENV=production \
    API_TOKEN=FAKE_NOT_A_SECRET

EXPOSE 8080

CMD ["npm", "start"]
