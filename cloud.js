/* =========================================================
   El Cubo de Madera · capa de nube (Supabase) + cola local
   ---------------------------------------------------------
   - Funciona sin Supabase configurado: la app queda 100% local.
   - Con Supabase: guarda un documento por taller (snapshot) y
     sube los cambios pendientes cuando hay conexión.
   - La configuración llega desde /api/config (Vercel) o desde
     localStorage/ventana (modo estático, p. ej. `python -m http.server`).
   Estados del indicador:
     online   → en línea, todo subido
     pending  → hay cambios en la cola esperando subir
     offline  → sin conexión o sin credenciales: se guarda local
   ========================================================= */
(() => {
  'use strict';

  const CLOUD_QUEUE_KEY = 'elcubo.queue';
  const CLOUD_CFG_KEY = 'elcubo.cloud';
  const TALLER_KEY = 'elcubo.taller';

  const Cloud = {
    cfg: { url: '', key: '', anonKey: '', taller: 'el-cubo-de-madera', enabled: false, source: 'none' },
    ready: false,
    online: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
    state: 'online',
    queue: [],
    lastSync: null,
    lastError: null,
    timer: null,
    busy: false,
    remoteUpdatedAt: null,
  };

  /* ---------- utilidades ---------- */
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } },
  };

  Cloud.queue = LS.get(CLOUD_QUEUE_KEY, []) || [];

  function log(...a) {
    if (window.__CUBO_DEBUG) console.log('[nube]', ...a);
  }

  /* ---------- configuración ---------- */
  function normalizeConfig(raw) {
    const c = raw || {};
    const url = String(c.url || c.supabaseUrl || c.SUPABASE_URL || '').replace(/\/+$/, '');
    const key = String(c.key || c.anonKey || c.anon_key || c.SUPABASE_ANON_KEY || c.SUPABASE_KEY || '');
    const taller = String(c.taller || c.SUPABASE_TALLER || LS.get(TALLER_KEY, 'el-cubo-de-madera'));
    const enabled = !!(c.enabled !== false && url && key && /^https?:\/\//.test(url));
    return { url, key, anonKey: key, taller, enabled, source: c.source || 'config' };
  }

  /** Lee la configuración: 1) guardada por el usuario, 2) /api/config, 3) variables del HTML */
  async function loadConfig() {
    const saved = LS.get(CLOUD_CFG_KEY, null);
    if (saved && saved.url && saved.key) {
      Cloud.cfg = normalizeConfig({ ...saved, source: 'local' });
      Cloud.ready = true;
      log('config local');
      return Cloud.cfg;
    }
    const inline = window.__CUBO_ENV__ || {};
    if (inline.url && inline.key) {
      Cloud.cfg = normalizeConfig({ ...inline, source: 'html' });
      Cloud.ready = true;
      log('config en html');
      return Cloud.cfg;
    }
    try {
      const res = await fetch('/api/config', { headers: { accept: 'application/json' }, cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        Cloud.cfg = normalizeConfig({ ...data, source: 'api' });
        Cloud.ready = true;
        log('config /api/config', Cloud.cfg.enabled);
        return Cloud.cfg;
      }
    } catch (e) { /* sin servidor (modo estático) */ }
    Cloud.cfg = normalizeConfig({ source: 'none' });
    Cloud.ready = true;
    return Cloud.cfg;
  }

  function setConfig(url, key, taller) {
    const cfg = normalizeConfig({ url, key, taller, source: 'local' });
    LS.set(CLOUD_CFG_KEY, { url: cfg.url, key: cfg.key, taller: cfg.taller });
    LS.set(TALLER_KEY, cfg.taller);
    Cloud.cfg = cfg;
    Cloud.ready = true;
    persistQueue();
    return cfg;
  }

  function clearConfig() { LS.del(CLOUD_CFG_KEY); Cloud.cfg = normalizeConfig({ source: 'none' }); }

  /* ---------- REST de Supabase ---------- */
  function headers(extra) {
    return {
      apikey: Cloud.cfg.key,
      authorization: 'Bearer ' + Cloud.cfg.key,
      'content-type': 'application/json',
      ...(extra || {}),
    };
  }

  async function rest(path, opts) {
    if (!Cloud.cfg.enabled) throw new Error('Supabase sin configurar');
    const url = `${Cloud.cfg.url}/rest/v1/${path}`;
    const res = await fetch(url, { ...opts, headers: headers(opts && opts.headers) });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Supabase ${res.status}: ${txt.slice(0, 180)}`);
    }
    if (res.status === 204) return null;
    return res.json().catch(() => null);
  }

  /* ---------- cola ---------- */
  function persistQueue() { LS.set(CLOUD_QUEUE_KEY, Cloud.queue); }
  Cloud.pending = () => Cloud.queue.length;

  /** encola un cambio; si ya había uno pendiente se reemplaza (snapshot) */
  function enqueue(snapshot, motivo) {
    Cloud.queue = [{ id: 'snap', kind: 'snapshot', motivo: motivo || 'cambio', ts: Date.now(), payload: snapshot }];
    persistQueue();
    notify();
    scheduleFlush(700);
  }

  let flushTimer = null;
  function scheduleFlush(ms) {
    clearTimeout(flushTimer);
    flushTimer = setTimeout(() => { Cloud.flush(); }, ms || 1200);
  }

  async function flush() {
    if (Cloud.busy) return;
    if (!Cloud.cfg.enabled) { notify(); return; }
    if (!navigator.onLine) { Cloud.online = false; notify(); return; }
    if (!Cloud.queue.length) { notify(); return; }
    Cloud.busy = true;
    notify();
    try {
      for (const item of [...Cloud.queue]) {
        await rest('cubo_documents?on_conflict=id,taller', {
          method: 'POST',
          headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify([{
            id: item.id,
            taller: Cloud.cfg.taller,
            kind: item.kind,
            payload: item.payload,
            schema_version: (item.payload && item.payload.v) || 4,
            updated_by: (item.payload && item.payload.SESION) || null,
          }]),
        });
        Cloud.queue = Cloud.queue.filter(q => !(q.id === item.id && q.ts === item.ts));
        persistQueue();
      }
      Cloud.lastSync = new Date();
      Cloud.lastError = null;
      notify();
    } catch (e) {
      Cloud.lastError = String(e.message || e);
      log('flush error', Cloud.lastError);
      notify();
    } finally {
      Cloud.busy = false;
      persistQueue();
      notify();
    }
  }

  /** trae el snapshot remoto (si existe) */
  async function pull() {
    if (!Cloud.cfg.enabled) return null;
    if (!navigator.onLine) return null;
    try {
      const rows = await rest(`cubo_documents?id=eq.snap&taller=eq.${encodeURIComponent(Cloud.cfg.taller)}&select=payload,updated_at&limit=1`);
      const row = Array.isArray(rows) ? rows[0] : null;
      Cloud.lastError = null;
      if (!row) return null;
      Cloud.remoteUpdatedAt = row.updated_at || null;
      return { payload: row.payload, updatedAt: row.updated_at };
    } catch (e) {
      Cloud.lastError = String(e.message || e);
      log('pull error', Cloud.lastError);
      return null;
    }
  }

  /* ---------- estado ---------- */
  function computeState(localCounts) {
    if (!Cloud.cfg.enabled) {
      return navigator.onLine ? 'offline' : 'offline';
    }
    if (!navigator.onLine) return 'offline';
    if (Cloud.queue.length) return 'pending';
    if (Cloud.busy) return 'pending';
    return 'online';
  }

  function notify() {
    const detail = {
      enabled: Cloud.cfg.enabled,
      state: navigator.onLine ? (Cloud.queue.length || Cloud.busy ? 'pending' : 'online') : 'offline',
      pending: Cloud.queue.length,
      lastSync: Cloud.lastSync,
      lastError: Cloud.lastError,
      taller: Cloud.cfg.taller,
      url: Cloud.cfg.url,
      source: Cloud.cfg.source,
    };
    Cloud.state = detail.state;
    window.dispatchEvent(new CustomEvent('cubo:nube', { detail }));
  }

  /* ---------- arranque ---------- */
  async function init() {
    await loadConfig();
    window.addEventListener('online', () => { Cloud.online = true; notify(); scheduleFlush(400); });
    window.addEventListener('offline', () => { Cloud.online = false; notify(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { scheduleFlush(600); }
    });
    if (Cloud.cfg.enabled) scheduleFlush(1500);
    notify();
    return Cloud.cfg;
  }

  /** prueba de conexión real: escribe y lee una fila de marca */
  async function test() {
    if (!Cloud.cfg.enabled) return { ok: false, error: 'Falta la URL y la llave (anon) de Supabase.' };
    try {
      await rest('cubo_marca?on_conflict=id', {
        method: 'POST',
        headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([{ id: 'prueba', updated_at: new Date().toISOString() }]),
      });
      const rows = await rest('cubo_marca?id=eq.prueba&select=id,updated_at&limit=1');
      return { ok: !!(rows && rows.length), rows };
    } catch (e) {
      return { ok: false, error: String(e.message || e) };
    }
  }

  window.CuboCloud = Object.assign(Cloud, {
    init, pull, flush, enqueue, setConfig, clearConfig, test, notify,
    get pendingCount() { return Cloud.queue.length; },
  });
})();
