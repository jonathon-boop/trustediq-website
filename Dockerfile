# Portable container — works on Railway, Fly.io, Cloud Run, etc.
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
ENV NODE_ENV=production
EXPOSE 8000
CMD ["node", "server.js"]
