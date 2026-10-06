FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
run npm install

COPY . .

run npx tsc

EXPOSE 4001

CMD ["node", "dist/server.js"]