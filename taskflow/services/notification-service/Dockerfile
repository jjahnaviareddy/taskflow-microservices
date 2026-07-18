FROM node:20-slim

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev=false

COPY . .
RUN npm run build

EXPOSE 4100
ENV PORT=4100
CMD ["npm", "start"]
