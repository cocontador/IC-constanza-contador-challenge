FROM python:3.13-slim AS base
WORKDIR /srv
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
RUN useradd --system app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Imagen de tests: agrega pytest sin ensuciar la imagen final.
FROM base AS test
COPY requirements-dev.txt .
RUN pip install --no-cache-dir -r requirements-dev.txt
COPY . .
USER app
CMD ["python", "-m", "pytest", "-v", "-p", "no:cacheprovider"]

# Imagen final: la última etapa es la que se usa por defecto.
FROM base
COPY . .
USER app
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]