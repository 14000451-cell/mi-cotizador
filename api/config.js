/* Configuración pública de la PWA (Vercel Serverless Function).
   Las variables de entorno se configuran en Vercel (Project → Settings → Environment Variables):
     SUPABASE_URL        https://xxxxx.supabase.co
     SUPABASE_ANON_KEY   llave pública (anon / publishable)
     SUPABASE_TALLER     opcional, identificador del taller (default: el-cubo-de-madera)
   NUNCA pongas la llave service_role aquí: solo la anon/publishable. */
module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }

  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '').trim();
  const taller = (process.env.SUPABASE_TALLER || 'el-cubo-de-madera').trim();
  const enabled = /^https?:\/\//.test(url) && key.length > 20;

  res.status(200).json({
    enabled,
    url: enabled ? url : '',
    key: enabled ? key : '',
    taller,
    app: 'el-cubo-de-madera',
    schema: 4,
    missing: enabled ? [] : [
      ...(url ? [] : ['SUPABASE_URL']),
      ...(key ? [] : ['SUPABASE_ANON_KEY']),
    ],
  });
};
