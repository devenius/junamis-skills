FROM node:22-alpine

WORKDIR /app
COPY package.json ./
COPY pg.mjs redis.mjs server.mjs ./

USER node
EXPOSE 3000 9000
CMD ["node", "server.mjs"]
