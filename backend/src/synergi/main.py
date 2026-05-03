from fastapi import FastAPI

app = FastAPI(
    title="Synergi",
    description="Agent-friendly issue tracker",
    version="0.1.0",
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
