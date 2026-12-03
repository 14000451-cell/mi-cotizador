#!/usr/bin/env node
/* Servidor local que replica lo que Vercel hace con esta PWA:
   - sirve los archivos estáticos de la raíz
   - expone /api/config leyendo .env.local o el entorno
   Uso:  node scripts/serve.js [puerto]   (por defecto 3000)
   Es solo para desarrollo: en producción manda Vercel. */
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const port = Number(process.argv[2] || process.env.PORT || 3000);

/* carga mínima de .env.local / .env (sin dependencias) */
function loadEnv() {
  for (const f of ['.env.local', '.env']) {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}
loadEnv();

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const configHandler = require(path.join(root, 'api', 'config.js'));

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let pathname = decodeURIComponent(url.pathname);

  /* /api/config → misma función que usa Vercel */
  if (pathname === '/api/config' || pathname === '/api/config/') {
    const shim = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
      status(c) { this.statusCode = c; return this; },
      json(o) {
        res.writeHead(this.statusCode, { ...this.headers, 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(o));
        return this;
      },
      end() { res.writeHead(this.statusCode, this.headers).end(); return this; },
    };
    try { configHandler(req, shim); }
    catch (e) { res.writeHead(500, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: String(e) })); }
    return;
  }

  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = path.join(root, path.normalize(pathname).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('No encontrado');
    return;
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    'content-type': TYPES[ext] || 'application/octet-stream',
    'cache-control': ext === '.html' || file.endsWith('sw.js') ? 'no-store' : 'public, max-age=60',
  });
  fs.createReadStream(file).pipe(res);
});

server.listen(port, '0.0.0.0', () => {
  const has = !!(process.env.SUPABASE_URL && (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY));
  console.log(`El Cubo de Madera · http://localhost:${port}`);
  console.log(has ? 'Supabase configurado (api/config activo).' : 'Sin variables de Supabase: modo local.');
});
