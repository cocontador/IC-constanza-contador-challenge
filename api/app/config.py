import os

MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
MONGO_DB = os.getenv("MONGO_DB", "compliance")

JWT_SECRET = os.getenv("JWT_SECRET", "")
SESSION_HOURS = 8
COOKIE_NAME = "session"
# Se apaga de forma explícita para usar http en local.
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "true").lower() == "true"