FROM ghcr.io/astral-sh/uv:0.11.26 AS uv
FROM python:3.12-slim
COPY --from=uv /uv /uvx /bin/
WORKDIR /app
COPY apps/ai-voice/pyproject.toml apps/ai-voice/uv.lock ./
COPY apps/ai-voice/app ./app
RUN uv sync --frozen --no-dev --no-editable
EXPOSE 8000
CMD ["/app/.venv/bin/uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
