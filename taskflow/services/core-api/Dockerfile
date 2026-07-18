FROM node:20-slim

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev=false

COPY . .
RUN npm run build

EXPOSE 4000
ENV PORT=4000
CMD ["npm", "start"]
