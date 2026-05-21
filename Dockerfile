FROM node:18-alpine

RUN apk add --no-cache ffmpeg

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY index.js ./

ENV PORT=3000
EXPOSE 3000

CMD ["node", "index.js"]
