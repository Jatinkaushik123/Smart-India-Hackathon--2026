"""Alert fan-out: WebSocket broadcast + optional Slack-compatible webhook."""

from fastapi import WebSocket

from app.core.config import settings


class ConnectionManager:
    """Tracks active WebSocket clients (dashboard live alert feed)."""

    def __init__(self) -> None:
        self.active: list[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active:
            self.active.remove(websocket)

    async def broadcast(self, message: dict) -> None:
        for websocket in list(self.active):
            try:
                await websocket.send_json(message)
            except Exception:
                self.disconnect(websocket)


manager = ConnectionManager()


def send_webhook(payload: dict) -> None:
    """POST a Slack-compatible message when ALERT_WEBHOOK_URL is configured."""
    if not settings.alert_webhook_url:
        return
    import httpx

    try:
        httpx.post(settings.alert_webhook_url, json={"text": payload.get("text", "MPLAD alert")}, timeout=5)
    except Exception:
        pass  # alerting must never break the pipeline