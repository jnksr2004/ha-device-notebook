"""Device Notebook integration."""
from pathlib import Path
from homeassistant.components.frontend import add_extra_js_url, remove_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.helpers import config_validation as cv
from .const import DOMAIN, URL
from .storage import Notebook
from .websocket_api import register


CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass, config):
    notebook = Notebook(hass)
    await notebook.load()
    await hass.http.async_register_static_paths([
        StaticPathConfig("/device_notebook/device-notebook.js", str(Path(__file__).parent / "frontend" / "device-notebook.js"), False)
    ])
    hass.data[DOMAIN] = notebook
    register(hass)
    return True


async def async_setup_entry(hass, entry):
    hass.data[DOMAIN].enabled = True
    add_extra_js_url(hass, URL)
    return True


async def async_unload_entry(hass, entry):
    notebook = hass.data[DOMAIN]
    async with notebook.lock:
        notebook.enabled = False
        remove_extra_js_url(hass, URL)
    return True
