from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI
from pymongo import AsyncMongoClient

from app import config
from app.deps import Db, get_current_user
from app.routes import auth, documents, summary


@asynccontextmanager
async def lifespan(app: FastAPI):
    if len(config.JWT_SECRET) < 32:
        raise RuntimeError("JWT_SECRET debe tener al menos 32 caracteres")
    # Un solo cliente para toda la app: PyMongo maneja el pool de conexiones.
    async with AsyncMongoClient(config.MONGO_URL) as client:
        app.state.db = client[config.MONGO_DB]
        yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

# Rutas públicas: solo estas dos.
public = APIRouter(prefix="/api")
public.include_router(auth.public_router)


@public.get("/health")
async def health(db: Db) -> dict:
    await db.command("ping")
    return {"status": "ok"}


# Todo lo que se agregue a este router exige sesión, aunque se nos olvide pedirla.
private = APIRouter(prefix="/api", dependencies=[Depends(get_current_user)])
private.include_router(auth.private_router)
private.include_router(documents.router)
private.include_router(summary.router)

app.include_router(public)
app.include_router(private)