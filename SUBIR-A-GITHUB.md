# Subir el repo a GitHub (2 minutos)

El repositorio local ya está listo y `origin` ya apunta a
`https://github.com/oben-bot/My-cotizador.git`.
Falta solo la autenticación: el sandbox no tiene tus credenciales de GitHub
(y no deberías pegarme un token en el chat; si lo haces, revócalo después).

## Opción A — Desde tu computadora (recomendado)

1. Descarga **`cubo-repo.zip`** del workspace y descomprímelo.
2. Abre una terminal **dentro** de esa carpeta (debe existir `.git`) y ejecuta:

```bash
git log --oneline          # deben aparecer 2 commits
git push -u origin main
```

Git te pedirá usuario y contraseña. En la contraseña pega un **Personal Access Token**
(GitHub → Settings → Developer settings → Personal access tokens → Fine-grained,
permiso *Contents: Read and write* sobre `My-cotizador`).

## Opción B — Clonar el repo vacío y copiar los archivos

```bash
git clone https://github.com/oben-bot/My-cotizador.git
cp -r /ruta/a/cubo/. cubo/   # sin .env.local
cd My-cotizador
git add -A
git commit -m "v4: marca y temas configurables + Supabase"
git push
```

## Opción C — GitHub CLI (si lo tienes instalado)

```bash
gh auth login
cd My-cotizador
git push -u origin main
```

## Verificación después del push

```bash
git ls-remote --heads origin     # debe listar refs/heads/main
```

En GitHub debes ver 18 archivos, **sin** `.env.local` y **sin** `.vercel/`.
El archivo `.env.example` lleva valores de ejemplo: las llaves reales solo van
en Vercel (Settings → Environment Variables) y en tu `.env.local`.

## Después del push

Vercel → proyecto `el-cubo-de-madera` → **Settings → Git → Connect Git Repository**
→ elige `oben-bot/My-cotizador`. Con eso cada `git push` publica automáticamente.
La configuración de build ya está en `vercel.json` (framework *Vite*, `npm run build`).
Detalle completo en `GUIA-GIT.md`.
