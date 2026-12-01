FROM node:22-bookworm-slim AS frontend
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ENV NEXT_PUBLIC_API_URL=http://127.0.0.1:8000 NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM python:3.12-slim-bookworm
WORKDIR /app/backend
COPY --from=frontend /usr/local/bin/node /usr/local/bin/node
COPY backend/pyproject.toml ./
COPY backend/src/ ./src/
RUN pip install --no-cache-dir .
COPY backend/load_demo.py backend/demo-obligations.json ./
COPY --from=frontend --chown=10001:10001 /app/.next/standalone/ /app/frontend/
COPY --from=frontend --chown=10001:10001 /app/.next/static/ /app/frontend/.next/static/
COPY scripts/start-demo.sh /app/start-demo.sh
ENV PYTHONUNBUFFERED=1 NEXT_TELEMETRY_DISABLED=1
USER 10001:10001
EXPOSE 3000
CMD ["bash", "/app/start-demo.sh"]
