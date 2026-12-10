FROM node:24-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --loglevel=verbose

COPY src ./src
COPY public ./public

EXPOSE 3000

CMD ["node", "src/index.js"]