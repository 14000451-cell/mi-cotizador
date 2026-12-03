# Publicar con Git + Vercel

El repositorio local ya está creado (`main`, commit inicial de la versión v4).
`.env.local` **no** está versionado: las llaves viven en Vercel y en tu `.env.local` local.

## 1. Crear el remoto y subir

En GitHub, GitLab o Bitbucket crea un repositorio **vacío** llamado `el-cubo-de-madera`
(sin README ni .gitignore, para no chocar con lo que ya existe). Después:

```bash
cd /ruta/a/cubo
git remote add origin https://github.com/<tu-usuario>/el-cubo-de-madera.git
git push -u origin main
```

Si usas SSH, cambia la URL por `git@github.com:<tu-usuario>/el-cubo-de-madera.git`.

## 2. Conectar el repo al proyecto de Vercel

El proyecto `el-cubo-de-madera` ya existe en Vercel con las tres variables cargadas.
Solo falta enlazar el repositorio:

1. Vercel → proyecto `el-cubo-de-madera` → **Settings → Git** → *Connect Git Repository*.
2. Elige el repo recién creado. Vercel detecta la configuración de `vercel.json`.
3. Verifica en **Settings → General**:
   - Framework Preset: **Vite** (o *Other*)
   - Build Command: `npm run build`
   - Output Directory: *(vacío, lo define `vercel.json`)*
   - Root Directory: `./`
4. **Settings → Environment Variables** deben existir para Production, Preview y Development:
   `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_TALLER`.
5. **Settings → Deployment Protection**: si está activo *Vercel Authentication* para
   todos los deployments, cualquier URL `*.vercel.app` responde `302` y no se puede probar
   desde fuera. Desactívalo mientras pruebas (o usa un dominio propio, que queda excluido).

## 3. Publicar

Cada `git push` a `main` crea un deployment de producción. Para forzarlo ahora:
Vercel → **Deployments → Redeploy** sobre el último.

## 4. Verificar (recomendado, en este orden)

```bash
curl -s https://el-cubo-de-madera.vercel.app/api/config
# esperado: {"enabled":true,...,"taller":"el-cubo-de-madera","schema":4,"missing":[]}
```

1. Abrir la app → el indicador de sincronización debe decir **en línea**.
2. Editar el nombre del taller y el tema → recargar → deben permanecer.
3. Cotizar y guardar → recargar en otro dispositivo con la misma config → el registro aparece
   (si estuvo sin señal, el indicador habrá mostrado **pendiente de subir** y luego *en línea*).
4. `sw.js` debe servirse con `Cache-Control: no-cache` y cachear `cubo-v4`.

## 5. Comandos útiles

```bash
git status                # qué cambió
git add -A && git commit -m "..."   # nuevo commit
git push                  # publicar (deploy automático)
npx vercel --prod         # alternativa: publicar sin depender del repo
```

## Reglas del repo

- **Nunca** subir `.env.local` ni llaves `service_role` / `sb_secret_`.
- Al frontend solo va la llave **publishable / anon**.
- `node scripts/build-check.js` antes de cada push: valida archivos y sintaxis.
