"""Persistent notes with serialized writes and optimistic concurrency."""
import asyncio
from datetime import datetime, timezone
from uuid import uuid4

from homeassistant.helpers.storage import Store
from .const import STORAGE_KEY


class Conflict(Exception):
    """A different editor has saved a newer note."""


class Notebook:
    def __init__(self, hass):
        self.store = Store(hass, 1, STORAGE_KEY, private=True, atomic_writes=True)
        self.notes = {}
        self.lock = asyncio.Lock()
        self.enabled = False

    async def load(self):
        data = await self.store.async_load()
        if data is not None:
            notes = data["notes"]
            if not isinstance(notes, dict):
                raise ValueError("Invalid notebook storage")
            self.notes = notes

    def get(self, device_id):
        return self.notes.get(device_id, {"text": "", "updated_at": None, "revision": ""}).copy()

    async def save(self, device_id, text, expected_revision):
        async with self.lock:
            if not self.enabled:
                raise RuntimeError("Device Notebook is disabled")
            if self.get(device_id)["revision"] != expected_revision:
                raise Conflict
            record = {
                "text": text,
                "updated_at": datetime.now(timezone.utc).isoformat(),
                "revision": uuid4().hex,
            }
            # Keep empty records as revision markers for stale browser tabs.
            new_notes = {**self.notes, device_id: record}
            await self.store.async_save({"notes": new_notes})
            # Store logs some disk errors instead of raising; verify the saved envelope.
            persisted = await self.store.async_load()
            if persisted != {"notes": new_notes}:
                raise RuntimeError("Notes could not be verified on disk; check Home Assistant logs")
            self.notes = new_notes
            return record.copy()
