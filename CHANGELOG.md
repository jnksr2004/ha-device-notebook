# Changelog

## 0.1.1 — Alpha bug fix

- Avoid setting the reflected HTMLElement.id property in the custom element constructor, which can make browser element creation fail.
- Search from the document across open shadow roots and add attachment diagnostics.
- Bump the frontend module cache key. Existing notes and config entries are retained.

Live validation remains pending.

## 0.1.0 — Alpha preview

- Initial native device-page notes card and editor.
- Local storage per device with timestamps and edit-conflict detection.
- Administrator-only WebSocket API and basic Markdown.
- Installation and smoke-test documentation.
- Repository metadata and basic syntax validation workflow.

Live Home Assistant testing and distribution validation remain outstanding.
