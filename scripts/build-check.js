#!/usr/bin/env node
/* Build sin dependencias: valida sintaxis, archivos requeridos y variables de entorno.
   Vercel ejecuta este script como buildCommand; si algo falta, el deploy debe fallar
   con un mensaje claro (nunca con un error opaco). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const must = ['index.html', 'app.js', 'cloud.js', 'manifest.webmanifest', 'sw.js', 'api/config.js', 'vercel.json', 'icon.svg'];
const errors = [];

for (const f of must) {
  if (!fs.existsSync(path.join(root, f))) errors.push(`Falta el archivo ${f}`);
}

/* sintaxis de los JS del cliente y de la función */
for (const f of ['app.js', 'cloud.js', 'api/config.js']) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  try {
    new vm.Script(fs.readFileSync(p, 'utf8'), { filename: f });
  } catch (e) {
    errors.push(`Error de sintaxis en ${f}: ${e.message}`);
  }
}

/* JSON válidos */
for (const f of ['manifest.webmanifest', 'vercel.json', 'package.json']) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  try { JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch (e) { errors.push(`JSON inválido en ${f}: ${e.message}`); }
}

/* la función de configuración debe responder sin explotar */
try {
  const handler = require(path.join(root, 'api/config.js'));
  let body = null;
  const res = {
    statusCode: 0,
    headers: {},
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    status(c) { this.statusCode = c; return this; },
    json(o) { body = o; return this; },
    end() { return this; },
  };
  handler({ method: 'GET', headers: {} }, res);
  if (res.statusCode !== 200) errors.push('api/config no responde 200');
  if (!body || typeof body.enabled !== 'boolean') errors.push('api/config no devuelve { enabled }');
} catch (e) {
  errors.push('api/config lanza excepción: ' + e.message);
}

/* aviso (no error) si no hay variables de entorno: la app sigue funcionando en local */
const hasEnv = !!(process.env.SUPABASE_URL && (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY));
const note = hasEnv
  ? `Supabase configurado para taller "${process.env.SUPABASE_TALLER || 'el-cubo-de-madera'}".`
  : 'Sin SUPABASE_URL / SUPABASE_ANON_KEY: la PWA funcionará 100% local (la nube queda inactiva).';

if (errors.length) {
  console.error('\n✗ Verificación de compilación fallida:\n');
  errors.forEach(e => console.error('  · ' + e));
  process.exit(1);
}
console.log('✓ Archivos y sintaxis correctos.');
console.log('· ' + note);
