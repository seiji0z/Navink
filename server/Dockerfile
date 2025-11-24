FROM node:20-slim
WORKDIR /usr/src/app

# copy package files and install production deps
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

# copy source
COPY . .

# Ensure OpenSSL is available for Prisma runtime in Debian-based image
RUN apt-get update -y \
 && apt-get install -y openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# Generate Prisma client for the container platform
RUN npx prisma generate || true

# build
RUN npm run build || true

EXPOSE 4000
ENV NODE_ENV=production
CMD ["node", "dist/index.js"]
