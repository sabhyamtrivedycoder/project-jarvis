from __future__ import annotations

import asyncio
import os
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from commands import handle_command, system_stats


class CommandRequest(BaseModel):
    text: str = Field(min_length=1, max_length=500)


class Hub:
    """Fan out status events to connected local HUD sessions."""

    def __init__(self) -> None:
        self.clients: set[WebSocket] = set()
        self.lock = asyncio.Lock()

    async def add(self, client: WebSocket) -> None:
        async with self.lock:
            self.clients.add(client)

    async def remove(self, client: WebSocket) -> None:
        async with self.lock:
            self.clients.discard(client)

    async def broadcast(self, payload: dict[str, Any]) -> None:
        async with self.lock:
            clients = tuple(self.clients)
        stale: list[WebSocket] = []
        for client in clients:
            try:
                await client.send_json(payload)
            except Exception:
                stale.append(client)
        for client in stale:
            await self.remove(client)


hub = Hub()


@asynccontextmanager
async def lifespan(_: FastAPI):
    task = asyncio.create_task(telemetry_loop())
    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="J.A.R.V.I.S. Local Assistant",
    summary="A localhost-only command and telemetry service for the J.A.R.V.I.S. HUD.",
    version="1.1.0",
    lifespan=lifespan,
)

DEFAULT_ORIGINS = (
    "http://localhost:3000,http://127.0.0.1:3000,"
    "https://sabhyamtrivedycoder.github.io"
)
allowed_origins = [
    origin.strip()
    for origin in os.getenv("JARVIS_ALLOWED_ORIGINS", DEFAULT_ORIGINS).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
    allow_credentials=False,
)


@app.middleware("http")
async def allow_secure_hud_to_reach_localhost(request, call_next):
    response = await call_next(request)
    origin = request.headers.get("origin")
    if (
        request.headers.get("access-control-request-private-network") == "true"
        and origin in allowed_origins
    ):
        response.headers["Access-Control-Allow-Private-Network"] = "true"
    return response


async def telemetry_loop() -> None:
    while True:
        try:
            await hub.broadcast({"type": "telemetry", "stats": await asyncio.to_thread(system_stats)})
        except Exception as exc:
            await hub.broadcast({"type": "status", "status": "degraded", "message": str(exc)})
        await asyncio.sleep(2)


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "online", "name": "J.A.R.V.I.S.", "mode": "local-only"}


@app.get("/api/stats")
async def stats() -> dict[str, Any]:
    return await asyncio.to_thread(system_stats)


@app.post("/api/command")
async def command(request: CommandRequest) -> dict[str, Any]:
    text = request.text.strip()
    if not text:
        return {"reply": "I didn't catch a command.", "kind": "error"}
    await hub.broadcast({"type": "state", "state": "listening"})
    try:
        result = await asyncio.to_thread(handle_command, text)
    except Exception:
        result = {"reply": "That command ran into a local system error.", "kind": "error"}
    await hub.broadcast({"type": "command", "text": text, **result})
    await hub.broadcast({"type": "state", "state": "speaking"})
    return result


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    origin = websocket.headers.get("origin")
    if origin and origin not in allowed_origins:
        await websocket.close(code=1008)
        return
    await websocket.accept()
    await hub.add(websocket)
    try:
        await websocket.send_json({"type": "state", "state": "idle"})
        while True:
            message = await websocket.receive_json()
            if message.get("type") != "command":
                continue
            text = message.get("text")
            if not isinstance(text, str) or not text.strip() or len(text) > 500:
                await websocket.send_json({"type": "error", "message": "Command must be 1–500 characters."})
                continue
            result = await asyncio.to_thread(handle_command, text.strip())
            await hub.broadcast({"type": "command", "text": text.strip(), **result})
    except (WebSocketDisconnect, RuntimeError, ValueError):
        pass
    finally:
        await hub.remove(websocket)
