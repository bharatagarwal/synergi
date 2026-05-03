from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from synergi.routers import issues_router, users_router

app = FastAPI(
    title="Synergi",
    description="Agent-friendly issue tracker",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users_router)
app.include_router(issues_router)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
