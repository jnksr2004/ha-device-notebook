"""Set up Device Notebook from the integrations UI."""
from homeassistant.config_entries import ConfigFlow
from .const import DOMAIN


class DeviceNotebookConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        if self._async_current_entries():
            return self.async_abort(reason="already_configured")
        if user_input is not None:
            return self.async_create_entry(title="Device Notebook", data={})
        return self.async_show_form(step_id="user")
