FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

# Run as an unprivileged user.
RUN useradd --create-home appuser
USER appuser

EXPOSE 5000

# Migrate, seed once (it skips if an admin exists) and serve.
CMD ["sh", "-c", "flask db upgrade && flask seed && gunicorn --bind 0.0.0.0:5000 --workers 2 app:app"]
