FROM node:22-alpine

WORKDIR /app

# Install backend production dependencies
COPY backend/package*.json ./backend/
RUN npm --prefix backend ci --omit=dev

# Install frontend dependencies (including Vite build tools) and build static bundle
COPY frontend/package*.json ./frontend/
RUN npm --prefix frontend ci --include=dev
COPY frontend ./frontend
RUN npm --prefix frontend run build && rm -rf frontend/node_modules

# Copy backend source
COPY backend ./backend

ENV NODE_ENV=production
ENV PORT=5000
ENV SERVE_FRONTEND=true

EXPOSE 5000

CMD ["node", "backend/src/server.js"]
