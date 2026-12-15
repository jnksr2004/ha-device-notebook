"""Administrator-only note commands."""
import probatio
from homeassistant.components import websocket_api as ws
from homeassistant.helpers import device_registry as dr
from .const import DOMAIN, MAX_LENGTH
from .storage import Conflict


def _notebook(hass, connection, msg):
    notebook = hass.data[DOMAIN]
    if not notebook.enabled:
        connection.send_error(msg["id"], "not_loaded", "Device Notebook is disabled")
        return None
    if dr.async_get(hass).async_get(msg["device_id"]) is None:
        connection.send_error(msg["id"], "not_found", "Device does not exist")
        return None
    return notebook


@ws.websocket_command({probatio.Required("type"): "device_notebook/get", probatio.Required("device_id"): str})
@ws.require_admin
@ws.async_response
async def get_note(hass, connection, msg):
    notebook = _notebook(hass, connection, msg)
    if notebook is not None:
        connection.send_result(msg["id"], notebook.get(msg["device_id"]))


@ws.websocket_command({
    probatio.Required("type"): "device_notebook/set",
    probatio.Required("device_id"): str,
    probatio.Required("text"): str,
    probatio.Required("expected_revision"): str,
})
@ws.require_admin
@ws.async_response
async def set_note(hass, connection, msg):
    notebook = _notebook(hass, connection, msg)
    if notebook is None:
        return
    text = msg["text"]
    if len(text) > MAX_LENGTH:
        connection.send_error(msg["id"], "invalid_format", f"Maximum note length is {MAX_LENGTH} characters")
        return
    try:
        record = await notebook.save(msg["device_id"], text, msg["expected_revision"])
    except Conflict:
        connection.send_error(msg["id"], "conflict", "Another editor changed this note. Copy your draft, cancel, then reload the note before saving again.")
        return
    connection.send_result(msg["id"], record)


def register(hass):
    ws.async_register_command(hass, get_note)
    ws.async_register_command(hass, set_note)
