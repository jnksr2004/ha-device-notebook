/* Device Notebook 0.1.1 — local-only native device page enhancement. */
(() => {
  const TAG = 'device-notebook-card';
  if (customElements.get(TAG)) return;
  const MAX = 20000;
  const pencil = 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z';
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  // Deliberately small Markdown subset; never interpret HTML or templates.
  function inline(parent, text) {
    const pattern = /\*\*([^*\n]+)\*\*|`([^`\n]+)`|\*([^*\n]+)\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;
    let end = 0;
    for (const m of text.matchAll(pattern)) {
      parent.append(document.createTextNode(text.slice(end, m.index)));
      if (m[1]) parent.append(el('strong', m[1]));
      else if (m[2]) parent.append(el('code', m[2]));
      else if (m[3]) parent.append(el('em', m[3]));
      else {
        const a = el('a', m[4]);
        try {
          const url = new URL(m[5]);
          if (!['https:', 'http:'].includes(url.protocol)) throw Error();
          a.href = url.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
          parent.append(a);
        } catch { parent.append(document.createTextNode(m[0])); }
      }
      end = m.index + m[0].length;
    }
    parent.append(document.createTextNode(text.slice(end)));
  }
  function markdown(parent, text) {
    let list = null;
    for (const line of text.split(/\r?\n/)) {
      const bullet = line.match(/^\s*[-*]\s+(.+)$/);
      const numbered = line.match(/^\s*\d+\.\s+(.+)$/);
      const heading = line.match(/^(#{1,6})\s+(.+)$/);
      if (bullet || numbered) {
        const kind = bullet ? 'UL' : 'OL';
        if (!list || list.tagName !== kind) { list = el(kind.toLowerCase()); parent.append(list); }
        const li = el('li'); inline(li, (bullet || numbered)[1]); list.append(li); continue;
      }
      list = null;
      const row = el(heading ? 'h4' : 'div', undefined, 'line');
      if (line) inline(row, heading ? heading[2] : line); else row.append(el('br'));
      parent.append(row);
    }
  }
  class NotebookCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({mode: 'open'});
      this.serial = 0; this.deviceId = null; this.record = null;
      this.editing = false; this.busy = false; this.error = '';
      this.draft = ''; this.hass = null;
      const style = el('style');
      style.textContent = `
        :host {display:block; min-width:0; color:var(--primary-text-color);}
        ha-card {display:block; padding:var(--ha-space-4,16px); box-sizing:border-box;}
        header {display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px;}
        h3 {font-size:var(--ha-font-size-l,18px); font-weight:500; margin:0;}
        h4 {margin:8px 0 2px; font-size:1em;}
        .body {min-height:40px; overflow-wrap:anywhere; line-height:1.5; user-select:text;}
        .line {white-space:pre-wrap;} ul,ol {padding-inline-start:22px; margin:4px 0;}
        a {color:var(--primary-color);} code {font-family:monospace; background:var(--secondary-background-color); padding:2px 4px; border-radius:4px;}
        .muted {color:var(--secondary-text-color); font-size:.9em;}
        footer {display:flex; align-items:center; justify-content:space-between; gap:6px; margin-top:10px; min-height:36px;}
        button {font:inherit; border:0; background:transparent; color:var(--primary-color); cursor:pointer; border-radius:8px; padding:9px 12px;}
        button:disabled {opacity:.5; cursor:default;} button:hover:not(:disabled) {background:var(--secondary-background-color);}
        button:focus-visible, textarea:focus-visible {outline:2px solid var(--primary-color); outline-offset:2px;}
        button.primary {background:var(--primary-color); color:var(--text-primary-color,#fff);}
        button.icon {display:grid; place-items:center; width:42px; height:42px; padding:8px; margin-inline-end:-8px;}
        svg {width:23px; height:23px; fill:currentColor;}
        textarea {box-sizing:border-box; width:100%; min-height:155px; resize:vertical; padding:10px; font:inherit; color:var(--primary-text-color); background:var(--secondary-background-color); border:1px solid var(--divider-color); border-radius:8px;}
        .actions {display:flex; justify-content:flex-end; flex-wrap:wrap; gap:4px; margin-top:8px;}
        .error {color:var(--error-color,#d32f2f); margin-top:8px; overflow-wrap:anywhere;}
        .hint {margin:6px 0; font-size:.8em; color:var(--secondary-text-color);}
      `;
      this.card = el('ha-card'); this.card.setAttribute('outlined', '');
      this.shadowRoot.append(style, this.card);
    }
    context(hass, id) {
      this.hass = hass;
      if (this.deviceId === id) return;
      this.deviceId = id; this.record = null; this.editing = false;
      this.draft = ''; this.error = ''; this.busy = false;
      this.load();
    }
    async load() {
      const serial = ++this.serial, id = this.deviceId;
      this.busy = true; this.error = ''; this.render();
      try {
        const record = await this.hass.callWS({type:'device_notebook/get', device_id:id});
        if (serial !== this.serial) return;
        this.record = record;
      } catch (err) {
        if (serial !== this.serial) return;
        this.record = null; this.error = err?.message || 'Could not load note.';
      } finally {
        if (serial === this.serial) { this.busy = false; this.render(); }
      }
    }
    button(label, click, cls) {
      const button = el('button', label, cls); button.type = 'button';
      button.addEventListener('click', click); return button;
    }
    async save() {
      if (!this.record || this.busy) return;
      const serial = ++this.serial, id = this.deviceId, draft = this.draft;
      this.busy = true; this.error = ''; this.render();
      try {
        const result = await this.hass.callWS({type:'device_notebook/set', device_id:id, text:draft, expected_revision:this.record.revision});
        if (serial !== this.serial) return;
        this.record = result; this.editing = false; this.draft = '';
      } catch (err) {
        if (serial !== this.serial) return;
        this.error = err?.message || 'Could not save note.';
      } finally {
        if (serial === this.serial) { this.busy = false; this.render(); }
      }
    }
    render() {
      const header = el('header'); header.append(el('h3', 'Device Notes'));
      const body = el('div', undefined, 'body');
      this.card.replaceChildren(header, body);
      if (this.editing) {
        const textarea = el('textarea'); textarea.value = this.draft;
        textarea.maxLength = MAX; textarea.disabled = this.busy;
        textarea.setAttribute('aria-label','Device notes');
        textarea.placeholder = 'Battery replacement dates, setup details, maintenance notes…';
        textarea.addEventListener('input', () => { this.draft = textarea.value; });
        body.append(textarea, el('div','Basic Markdown supported. Save an empty note to clear it.','hint'));
        const actions = el('div', undefined, 'actions');
        const cancel = this.button('Cancel', () => {this.editing=false; this.draft=''; this.error=''; this.load();});
        const save = this.button(this.busy ? 'Saving…' : 'Save', () => this.save(), 'primary');
        cancel.disabled = save.disabled = this.busy;
        actions.append(cancel, save); body.append(actions);
      } else if (!this.record) {
        body.append(el('div', this.busy ? 'Loading notes…' : 'Notes unavailable.', 'muted'));
        if (!this.busy) body.append(this.button('Retry', () => this.load()));
      } else {
        if (this.record.text.trim()) markdown(body, this.record.text);
        else body.append(el('div','No notes yet. Select the pencil to add one.','muted'));
        const footer = el('footer');
        const stamp = this.record.updated_at ? 'Updated ' + new Date(this.record.updated_at).toLocaleString() : '';
        footer.append(el('span',stamp,'muted'));
        const edit = this.button('', () => {
          this.editing=true; this.draft=this.record.text; this.error=''; this.render();
          this.shadowRoot.querySelector('textarea')?.focus();
        }, 'icon');
        edit.title='Edit device notes'; edit.setAttribute('aria-label','Edit device notes');
        const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('aria-hidden','true');
        const path = document.createElementNS(svg.namespaceURI,'path'); path.setAttribute('d',pencil); svg.append(path); edit.append(svg);
        footer.append(edit); this.card.append(footer);
      }
      if (this.error) { const error = el('div',this.error,'error'); error.setAttribute('role','alert'); this.card.append(error); }
    }
  }
  customElements.define(TAG, NotebookCard);
  // Locate the native page across open shadow roots. Never patch HA prototypes.
  function findPage(root) {
    if (!root) return null;
    const direct = root.querySelector('ha-config-device-page');
    if (direct?.isConnected) return direct;
    for (const node of root.querySelectorAll('*')) {
      if (!node.shadowRoot) continue;
      const result = findPage(node.shadowRoot);
      if (result) return result;
    }
    return null;
  }
  let page = null, card = null, warned = false, status = '';
  function report(next) {
    if (status === next) return;
    status = next;
    console.debug('[Device Notebook] ' + next);
  }
  function tick() {
    try {
      const route = location.pathname.match(/^\/config\/devices\/device\/([^/]+)\/?$/);
      if (!route) { card?.remove(); card = null; page = null; status = ''; return; }
      if (!page?.isConnected || page.deviceId !== route[1]) page = findPage(document);
      if (!page?.shadowRoot || page.deviceId !== route[1]) { report('Waiting for native device page'); return; }
      const hass = page.hass;
      if (!hass?.user?.is_admin || typeof hass.callWS !== 'function') { card?.remove(); card = null; report('Waiting for administrator session'); return; }
      const cols = [...page.shadowRoot.querySelectorAll('.container > .column')];
      if (!cols.length) { report('Waiting for device columns'); return; }
      const activity = page.shadowRoot.querySelector('ha-logbook');
      const target = activity?.closest('.column') || cols.at(-1);
      if (!card || !(card instanceof NotebookCard)) card = new NotebookCard();
      if (card.parentElement !== target || target.lastElementChild !== card) target.append(card);
      card.context(hass, page.deviceId);
      report('Device Notes card attached');
    } catch (err) {
      if (!warned) { console.warn('[Device Notebook] Could not attach card', err); warned = true; }
    } finally {
      setTimeout(tick, location.pathname.startsWith('/config/devices/device/') ? 400 : 1200);
    }
  }
  console.info('[Device Notebook] 0.1.1 loaded');
  tick();
})();
