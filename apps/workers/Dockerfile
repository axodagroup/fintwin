FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig*.json ./
COPY apps ./apps
COPY packages ./packages
COPY provider-adapters ./provider-adapters
ENV NODE_ENV=production
CMD ["npm", "run", "start:workers"]
