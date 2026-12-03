# El Cubo de Madera · PWA de cotizaciones, pedidos y cobros

Aplicación web instalable (PWA) para el taller de corte láser **El Cubo de Madera** (SLP).
Español de México, moneda MXN con formato `$1,234.56`, tema oscuro glassmorphism con acentos cyan/teal.
Pensada para usarse **con una mano en el celular** y también en laptop. Sin backend: todos los datos viven en el navegador.

---

## v3 · qué cambió

### 1. Escritura segura en campos numéricos (corrección crítica)
- Los campos numéricos usan `data-live="…"`; al teclear **nunca** se vuelve a pintar el contenedor del input.
  Solo se actualizan por id los nodos dependientes (resumen, totales, desglose, vista previa, mini barra de total).
- La normalización (redondeo, mínimo, decimales) ocurre **solo** en `change` / `focusout`; jamás mientras se escribe.
- La tarjeta **Precio por pieza (editable)** vive en un nodo persistente (`#cotPrecioSlot`) que no se reemplaza,
  por lo que conserva foco y cursor dígito a dígito.
- Los botones **− / +** siguen disponibles para ajustes rápidos de medidas y cantidad.
- Verificado con tecleo real de `1250` y `4500`: el valor se conserva completo y el foco no se pierde.

### 2. Máscara diaria simple + Modo Avanzado
- **Inicio** quedó reducido a lo indispensable: alerta del día (si hay), entregas de hoy, por cobrar,
  «lo que sigue» (máx. 3 avisos), cobrado del mes y equipo activo.
- **Barra inferior corregida**: el «+» central ahora es una celda propia de la rejilla
  (`1fr 1fr 72px 1fr 1fr`) con su propia etiqueta debajo; no encima ni textos ni iconos (0 solapamientos medidos).
- **Ajustes → Costos** solo muestra lo entendible (merma, margen objetivo, cobro mínimo, anticipo).
  Fórmula, exponente de curva, costo de láser, tarifa por hora, modificadores y reglas de campos se movieron a
  **Modo avanzado**, con interruptor dentro de Ajustes (se guarda en el navegador: `body.dev`).
- En móvil la cabecera se compacta (el nombre de la marca nunca se corta).

### 3. Flujo operativo sin fricción
- **Cotizar**: catálogo en rejilla (producto + precio por pieza), stepper − input + para medidas,
  acabados aplicables, cantidad, adelanto sugerido y total. *Cotizar no vende.*
- **Cotizaciones**: seguimiento, aceptar (abre el alta de pedido) o marcar pérdida con motivo.
- **Pedidos y seguimiento**: solo trabajos aceptados/vendidos. Cliente, trabajador con ID, especificaciones
  según modelo (sin campos inaplicables), **adelanto obligatorio antes de iniciar**, fecha de entrega,
  alertas de 24 h y del día, reagendar, marcar entregado / cobrado / adeudo.
- **Dinero**: solo cobros y ganancias — cobrado del mes, total del año, producto más rentable, piezas vendidas,
  adeudos, captura rápida de cobro, gráficas y pérdidas. Nada de inventario ni material.

### 4. Persistencia local confiable
- Clave `localStorage`: **`elcubo.v3`**, con debounce de 250 ms; también guarda al cambiar de pestaña o cerrar.
- Al recargar se restauran cotizaciones, pedidos, cobros, pérdidas, modelos, trabajadores, ajustes, modo avanzado y el borrador.
- Los datos de ejemplo se siembran solo la primera vez.
- **Ajustes → Datos**: último guardado automático, contadores, respaldar (JSON), restaurar (importar) y borrar datos locales.

### Requisitos heredados, vigentes
- PWA instalable (manifest + service worker + íconos), funciona sin señal.
- Indicador de sincronización siempre visible: **en línea / sin conexión / pendiente de subir**.
- Cada registro muestra **autor (ID del trabajador) y fecha/hora**.
- Ayudas cortas y estados vacíos en todas las listas.
- El presupuesto del cliente **no** revela costos, margen ni fórmula.
- **Guardar nunca depende de descargar PDF/imagen** (copiar mensaje e imprimir son opcionales).
- No se crea un producto por cada tamaño: **modelos + medidas**.
- El precio total nunca modifica el precio por pieza.
- Con «Caja» no se pregunta LED ni doble capa.
- La entrega se cumple por **día completo**, no por horas.

---

## Cómo usarla

1. Abrir la app en el navegador (servir la carpeta con cualquier servidor estático).
2. En el celular: menú del navegador → *Agregar a pantalla de inicio*.
3. Uso diario: **Cotizar** → guardar → **Cotizaciones** (seguimiento) → al aceptar se crea el **Pedido** →
   registrar **adelanto** → avanzar etapas → **Entregado** → cobrar el saldo en **Dinero**.

## Estructura

```
index.html              # estructura, estilos y sprite de iconos
app.js                  # motor de precios, escritura segura, persistencia y vistas
manifest.webmanifest    # instalación PWA
sw.js                   # caché offline
icon-*.png              # íconos 192 / 512 / maskable
```

## Modelo de precios (referencia rápida)

- `precioPieza = precio base del modelo × factor de medidas × modificadores de acabados`
- Cajas (`tipo: 'vol'`): `factor = (volumen ÷ volumen base)^0.68`
- Planos (`tipo: 'lado'`): `factor = (lado mayor ÷ base)^CFG.exp` (1.40 por defecto)
- Descuento por volumen: 5+/10+/20+/50+ piezas → 5 / 8 / 12 / 18 %
- Piso de costo con merma 8 %, láser $3.50/min, tarifa $180/h, cobro mínimo $60
- Redondeo a $10 · anticipo 50 % · avisos de entrega a 5 días

---

## Novedades v4 — marca, temas y nube

### 1. Marca configurable (Ajustes → Taller)
- Nombre de la app/taller, equipo, teléfono, correo y notas de cotización.
- Logo: **archivo o cámara** (JPG/PNG/WEBP) o el **ícono SVG por defecto**. Los raster se reducen a 320 px y se guardan como `dataURL` PNG en `localStorage` (`elcubo.v3`, `v:4`).
- Lo que se escribe se refleja al instante en el **encabezado**, la **tarjeta de cotización** y el **documento del cliente** (`#printSheet`). Se puede quitar el logo y volver al genérico.
- Si hay nube activa, la marca también se sincroniza (`cubo_marca`).

### 2. Tres temas persistentes
| Tema | Fondo | Acento | Uso |
|---|---|---|---|
| Oscuro Cyan | `#04121a` | `#2ee9d6` | taller con poca luz (predeterminado) |
| Oscuro Grafito | `#0e0f12` | `#fbbf24` | alto contraste, ámbar |
| Claro Taller | `#f4f2ec` | `#0d9488` | plena luz del día |

- Cada tema redefine **todos** los tokens de color (incluidos `--ok/--warn/--bad` y `color-scheme`); nunca hay colores fijos en el código.
- El tema se guarda y se reaplica al abrir; también actualiza `<meta name="theme-color">`.
- Didáctica: botones, chips, interruptores y pestañas seleccionadas se resaltan; el bloque de **resultado/precio** hace un pulso sutil al actualizarse; ayudas breves junto a los campos que lo necesitan.

### 3. Supabase + Vercel
- `cloud.js` expone `CuboCloud` (IIFE): `init / pull / flush / enqueue / test / setConfig / clearConfig` y emite el evento `cubo:nube`.
- `api/config.js` (función serverless) entrega `{enabled, url, key, taller, app, schema:4}` leído de las variables de entorno. **Nunca** hay llaves escritas en el repo.
- Cola local offline: si no hay señal, los cambios se guardan y se reintentan al volver; el indicador muestra **en línea / sin conexión / pendiente de subir** y, sin configuración, dice **Local**.
- Tablas en Supabase (RLS con llave *publishable*, nunca `service_role`): `cubo_documents` (`id='snap'`) y `cubo_marca`.

### Variables de entorno
| Variable | Dónde | Para qué |
|---|---|---|
| `SUPABASE_URL` | Vercel + `.env.local` | proyecto de Supabase |
| `SUPABASE_ANON_KEY` | Vercel + `.env.local` | llave pública (publishable) |
| `SUPABASE_TALLER` | Vercel + `.env.local` | identificador del taller, `el-cubo-de-madera` |

Local: copiar `.env.example` a `.env.local` (está en `.gitignore`, no se sube). En Vercel se cargan en *Settings → Environment Variables* para production/preview/development. Sin variables, la app funciona 100 % local.

### Desplegar en Vercel
El proyecto es **estático + una función serverless** (`api/config.js`). El framework del proyecto debe quedar en **Vite** (o *Other*) y el build en `npm run build`.

```bash
npm i -g vercel
vercel login
vercel link            # proyecto: el-cubo-de-madera
vercel --prod          # publica index.html, app.js, cloud.js, sw.js, íconos y api/config.js
```

Verificación después del deploy:
1. `GET https://<dominio>/api/config` → `{"enabled":true,"taller":"el-cubo-de-madera", ...}`.
2. Abrir la app: el indicador debe decir **en línea**.
3. Si el equipo tiene *Deployment Protection* activa, cualquier URL `*.vercel.app` responde `302` hacia Vercel Authentication: desactivarla en *Settings → Deployment Protection* para poder probar desde fuera.

### Estructura v4
```
index.html              # estructura, 3 temas y sprite de iconos
app.js                  # motor de precios, marca, temas, nube, persistencia y vistas
cloud.js                # cliente Supabase con cola offline
api/config.js           # función serverless: configuración desde variables de entorno
scripts/serve.js        # servidor local con /api/config y .env.local
scripts/build-check.js  # verificación previa al build
manifest.webmanifest     sw.js (caché cubo-v4)
icon.svg · icon-*.png
```

