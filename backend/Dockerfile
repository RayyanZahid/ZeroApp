FROM python:3.12-slim AS base

RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

# Non-root user
RUN groupadd --system --gid 1001 enclivia && useradd --system --uid 1001 --gid enclivia enclivia

WORKDIR /app

# Install dependencies
COPY pyproject.toml uv.lock* ./
RUN pip install --no-cache-dir .

# Copy application
COPY schema.sql .
COPY app/ app/
COPY ov.conf /home/enclivia/.openviking/ov.conf

# Pre-create OpenViking data dir (volume mount target)
RUN mkdir -p /app/openviking_data

# Own files
RUN chown -R enclivia:enclivia /app /home/enclivia
USER enclivia

EXPOSE 8000

HEALTHCHECK --interval=15s --timeout=5s --retries=3 --start-period=10s \
    CMD curl -f http://localhost:8000/health || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
