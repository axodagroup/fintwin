FROM node:24-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS runtime
COPY tsconfig*.json vitest.config.ts ./
COPY apps ./apps
COPY packages ./packages
COPY provider-adapters ./provider-adapters
ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "run", "start:core"]
