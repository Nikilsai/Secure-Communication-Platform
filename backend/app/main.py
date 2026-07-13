from fastapi import FastAPI

from app.api.auth import router as auth_router
from app.api.users import router as users_router
from fastapi.middleware.cors import CORSMiddleware

from app.models.user import User
from app.models.user_session import UserSession
from app.models.user_key import UserKey
from app.api import chat
from app.api import realtime
from app.api import files

app = FastAPI(
    title="Secure Communication API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
       
    "http://localhost:5173",
    "https://securedcommunication.netlify.app",

    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(users_router)


@app.get("/")
def root():
    return {
        "message": "Secure Communication API"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }

app.include_router(chat.router)
app.include_router(realtime.router)
app.include_router(files.router)
