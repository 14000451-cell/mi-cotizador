/* =========================================================
   El Cubo de Madera · función serverless /api/config
   ---------------------------------------------------------
   Entrega la configuración pública de Supabase leyendo las
   variables de entorno (Vercel / .env.local). Nunca hay
   llaves escritas en el repo: solo se expone la llave anon /
   publishable (protegida por RLS en Supabase).

   Respuesta: { enabled, url, key, taller, app, schema, missing }
   - enabled: true solo si hay URL y llave válidas (https)
   - missing: lista de variables faltantes (para diagnóstico)
   Sin variables la app funciona 100% local (enabled:false).
   ========================================================= */
module.exports = function handler(req, res) {
  const url = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = String(
    process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || ''
  );
  const taller = String(process.env.SUPABASE_TALLER || 'el-cubo-de-madera');

  const missing = [];
  if (!url) missing.push('SUPABASE_URL');
  if (!key) missing.push('SUPABASE_ANON_KEY');

  const enabled = !!(url && key && /^https?:\/\//.test(url));

  res.status(200).json({
    enabled,
    url,
    key,
    taller,
    app: 'el-cubo-de-madera',
    schema: 4,
    missing,
  });
};
