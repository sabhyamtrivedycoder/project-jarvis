from __future__ import annotations

import asyncio
import os
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from commands import handle_command, system_stats


class CommandRequest(BaseModel):
    text: str


class Hub:
    def __init__(self) -> None:
        self.clients: set[WebSocket] = set()

    async def broadcast(self, payload: dict[str, Any]) -> None:
        stale = []
        for client in self.clients:
            try:
                await client.send_json(payload)
            except Exception:
                stale.append(client)
        for client in stale:
            self.clients.discard(client)


hub = Hub()


@asynccontextmanager
async def lifespan(_: FastAPI):
    task = asyncio.create_task(telemetry_loop())
    yield
    task.cancel()


app = FastAPI(title="J.A.R.V.I.S. Local Assistant", version="1.0.0", lifespan=lifespan)
allowed_origins = os.getenv("JARVIS_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
app.add_middleware(CORSMiddleware, allow_origins=allowed_origins, allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


async def telemetry_loop() -> None:
    while True:
        await hub.broadcast({"type": "telemetry", "stats": system_stats()})
        await asyncio.sleep(2)


@app.get("/api/health")
async def health() -> dict:
    return {"status": "online", "name": "J.A.R.V.I.S."}


@app.get("/api/stats")
async def stats() -> dict:
    return system_stats()


@app.post("/api/command")
async def command(request: CommandRequest) -> dict:
    await hub.broadcast({"type": "state", "state": "listening"})
    result = await asyncio.to_thread(handle_command, request.text)
    await hub.broadcast({"type": "command", "text": request.text, **result})
    await hub.broadcast({"type": "state", "state": "speaking"})
    return result


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    await websocket.accept()
    hub.clients.add(websocket)
    try:
        await websocket.send_json({"type": "state", "state": "idle"})
        while True:
            message = await websocket.receive_json()
            if message.get("type") == "command" and isinstance(message.get("text"), str):
                result = await asyncio.to_thread(handle_command, message["text"])
                await hub.broadcast({"type": "command", "text": message["text"], **result})
    except WebSocketDisconnect:
        hub.clients.discard(websocket)
