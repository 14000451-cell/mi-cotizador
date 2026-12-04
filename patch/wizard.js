
/* =========================================================
   REFERENCIAS DE PRECIO · tabla libre, SIN fórmulas
   Cada fila es un precio que tú pones. La app solo sugiere
   la referencia más parecida; el precio final siempre es tuyo.
   ========================================================= */
let REFS = [
  { id: 'r01', cat: 'Llaveros', nombre: 'Llavero MDF', mat: 'MDF', medida: '', variante: '', precio: 25, precioMax: 35, mayoreo: 20, desde: 20, base: null, nota: 'Mayoreo desde 20 piezas.' },
  { id: 'r02', cat: 'Llaveros', nombre: 'Llavero acrílico', mat: 'Acrílico', medida: '', variante: '', precio: 35, precioMax: 45, mayoreo: 30, desde: 15, base: null, nota: 'Mayoreo desde 15 piezas.' },
  { id: 'r03', cat: 'Llaveros', nombre: 'Llavero religioso (bautizo, comunión, confirmación)', mat: 'MDF', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r04', cat: 'Llaveros', nombre: 'Llavero San Judas Tadeo pintado a mano', mat: 'MDF', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r05', cat: 'Cajas', nombre: 'Caja charola con tapa', mat: 'MDF', medida: '30x40 cm', variante: '', precio: 100, precioMax: null, mayoreo: 80, desde: null, base: 70, nota: 'A clientes base se les deja hasta en 70.' },
  { id: 'r06', cat: 'Cajas', nombre: 'Caja para botella', mat: 'MDF', medida: '', variante: 'Sencilla', precio: 120, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r07', cat: 'Cajas', nombre: 'Caja para botella', mat: 'MDF', medida: '', variante: 'Con logo y frase grabados', precio: 135, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r08', cat: 'Cajas', nombre: 'Caja para botella', mat: 'MDF', medida: '', variante: 'Diseño personalizado (desde el diseño)', precio: 165, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r09', cat: 'Cajas', nombre: 'Bolsa o caja en forma de bolsa', mat: 'MDF', medida: '18x15x8 cm', variante: 'Pintada y con adornos', precio: 65, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r10', cat: 'Cajas', nombre: 'Caja por diseño (con tapa, sin tapa, desayunador, círculo…)', mat: 'MDF', medida: '', variante: 'Según diseño y complejidad', precio: null, precioMax: 120, mayoreo: null, desde: null, base: null, nota: 'Hasta $120 según diseño, complejidad y medidas.' },
  { id: 'r11', cat: 'Cajitas y recuerdos', nombre: 'Cajita personalizada (nombre, fecha o frase)', mat: 'MDF', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r12', cat: 'Cajitas y recuerdos', nombre: 'Recuerdo religioso / nicho', mat: 'MDF', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r13', cat: 'Letreros', nombre: 'Letrero para fiestas (nombres, figuras, frases)', mat: 'MDF', medida: '30x50 cm', variante: 'Sencillo', precio: 280, precioMax: null, mayoreo: null, desde: null, base: null, nota: 'Se cobra por medida.' },
  { id: 'r14', cat: 'Letreros', nombre: 'Letrero para fiestas (nombres, figuras, frases)', mat: 'MDF', medida: '30x50 cm', variante: 'Doble', precio: 350, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r15', cat: 'Letreros', nombre: 'Letrero pintado', mat: 'MDF', medida: '80x80 cm', variante: 'Pintado', precio: 600, precioMax: null, mayoreo: null, desde: null, base: null, nota: 'El más grande que he hecho en este formato.' },
  { id: 'r16', cat: 'Letreros', nombre: 'Letrero con código QR', mat: 'Acrílico', medida: '', variante: 'Espejo negro y dorado', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r17', cat: 'Letreros', nombre: 'Letrero personalizado con nombre (negocio)', mat: '', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r18', cat: 'Logos', nombre: 'Logo personalizado (acrílico y MDF)', mat: 'Mixto', medida: '30x30 cm', variante: 'Chico', precio: 750, precioMax: 1200, mayoreo: null, desde: null, base: null, nota: 'Varía por acrílico, luz LED, colores y dimensiones. Instalación aparte.' },
  { id: 'r19', cat: 'Logos', nombre: 'Logo redondo grande (MDF con acrílico)', mat: 'Mixto', medida: '100 cm redondo', variante: 'Grande', precio: 8000, precioMax: null, mayoreo: null, desde: null, base: null, nota: 'El más grande que he hecho.' },
  { id: 'r20', cat: 'Temporada', nombre: 'Esfera navideña', mat: 'MDF', medida: '10 cm', variante: '', precio: 25, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r21', cat: 'Temporada', nombre: 'Esfera navideña', mat: 'MDF', medida: '30 cm', variante: '', precio: 50, precioMax: null, mayoreo: null, desde: null, base: null, nota: 'Entre 10 y 30 cm: pon el precio según tamaño.' },
  { id: 'r22', cat: 'Día de Muertos', nombre: 'Calaverita', mat: 'MDF', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r23', cat: 'Día de Muertos', nombre: 'Portavela', mat: 'MDF', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r24', cat: 'Día de Muertos', nombre: 'Decoración para altar', mat: 'MDF', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r25', cat: 'Hogar', nombre: 'Perchero personalizado', mat: 'MDF', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r26', cat: 'Hogar', nombre: 'Servilletero de madera', mat: 'Madera', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r27', cat: 'Grabado láser', nombre: 'Cantarito grabado', mat: '', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' },
  { id: 'r28', cat: 'Grabado láser', nombre: 'Grabado de logo o nombre', mat: '', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: 'En diferentes materiales.' }
];
/* extras: conceptos que se suman al trabajo. cats vacío = aplica a todo */
let EXTRAS = [
  { id: 'x01', nombre: 'Instalación', monto: 300, cats: ['Logos', 'Letreros'] },
  { id: 'x02', nombre: 'Luz LED', monto: 0, cats: ['Logos', 'Letreros'] },
  { id: 'x03', nombre: 'Pintado', monto: 0, cats: [] },
  { id: 'x04', nombre: 'Grabado de logo o frase', monto: 0, cats: [] },
  { id: 'x05', nombre: 'Diseño personalizado', monto: 0, cats: [] },
  { id: 'x06', nombre: 'Envío o empaque', monto: 0, cats: [] }
];
const MATS_BASE = ['MDF', 'Acrílico', 'Mixto', 'Madera'];
const refById = id => REFS.find(r => r.id === id);
const refNombre = r => r ? r.nombre + (r.variante ? ' · ' + r.variante : '') : '';
const refPrecioTxt = r => r.precio != null
  ? mxn(r.precio) + (r.precioMax ? '–' + mxn(r.precioMax).replace('$', '') : '')
  : (r.precioMax ? 'hasta ' + mxn(r.precioMax) : 'sin precio');

/* ---- helpers para mostrar trabajos libres o antiguos ---- */
function nomProd(x) { return (x && x.nombre) || modelById(x && x.modelId).nombre; }
function catProd(x) { return (x && x.cat) || modelById(x && x.modelId).cat; }
function medidasTxt(x) {
  if (x && x.medida) return x.medida;
  const m = modelById(x && x.modelId);
  return (m.dims || []).map(d => `${d.l} ${((x && x.dims) || {})[d.k] ?? '—'} cm`).join(' × ');
}
function extrasTxt(x) {
  return (x && x.extras && x.extras.length) ? x.extras.map(e => e.nombre + (e.monto ? ' ' + mxn(e.monto) : '')).join(', ') : '';
}

/* =========================================================
   COTIZAR · asistente paso a paso
   Cada respuesta descarta opciones de la siguiente.
   ========================================================= */
function wzNuevo() {
  return { cat: null, libre: false, mat: null, refId: null, sinRef: false, nombre: '', medida: '', precio: null,
    cant: 1, extras: {}, cliente: '', tel: '', notas: '', estado: 'En espera' };
}
let WZ = wzNuevo();
const wzRef = () => WZ.refId ? refById(WZ.refId) : null;
const wzCats = () => [...new Set(REFS.map(r => r.cat))];
const wzMats = () => [...new Set(REFS.filter(r => r.cat === WZ.cat && r.mat).map(r => r.mat))];
const wzListo = () => !!(WZ.refId || WZ.sinRef || WZ.libre);
function wzRefs() {
  return REFS.filter(r => r.cat === WZ.cat && (!WZ.mat || !r.mat || r.mat === WZ.mat));
}
function wzExtrasAplican() {
  return EXTRAS.filter(x => !x.cats.length || x.cats.includes(WZ.cat));
}
/** precio sugerido por la referencia (el usuario lo puede cambiar) */
function wzSugerido() {
  const r = wzRef(); if (!r) return null;
  if (r.mayoreo && r.desde && WZ.cant >= r.desde) return r.mayoreo;
  return r.precio;
}
const wzUnit = () => WZ.precio != null ? WZ.precio : (wzSugerido() || 0);
function wzExtrasTotal() {
  return Object.values(WZ.extras).reduce((s, e) => s + (e.on ? (+e.monto || 0) : 0), 0);
}
const wzTotal = () => wzUnit() * Math.max(1, WZ.cant || 1) + wzExtrasTotal();
function wzNombre() { return WZ.nombre || refNombre(wzRef()); }

function wzCat(c) { WZ = { ...wzNuevo(), cliente: WZ.cliente, tel: WZ.tel }; if (c === '__libre') WZ.libre = true; else WZ.cat = c; if (WZ.cat && wzMats().length <= 1) WZ.mat = wzMats()[0] || ''; renderCotizar(); }
function wzMat(m) { WZ.mat = m; WZ.refId = null; WZ.sinRef = false; renderCotizar(); }
function wzPickRef(id) {
  WZ.refId = id; WZ.sinRef = false; WZ.precio = null;
  const r = refById(id); WZ.nombre = refNombre(r); WZ.medida = r.medida || '';
  if (r.mat && !WZ.mat) WZ.mat = r.mat;
  renderCotizar();
}
function wzSinRef() { WZ.refId = null; WZ.sinRef = true; WZ.precio = null; WZ.nombre = ''; renderCotizar(); }
function wzVolver(paso) {
  if (paso === 'cat') { WZ = { ...wzNuevo(), cliente: WZ.cliente, tel: WZ.tel }; }
  if (paso === 'mat') { WZ.mat = null; WZ.refId = null; WZ.sinRef = false; WZ.precio = null; }
  if (paso === 'ref') { WZ.refId = null; WZ.sinRef = false; WZ.precio = null; }
  renderCotizar();
}
function wzExtra(id) {
  const x = EXTRAS.find(e => e.id === id); if (!x) return;
  const cur = WZ.extras[id];
  WZ.extras[id] = { on: !(cur && cur.on), monto: cur ? cur.monto : x.monto };
  renderCotizar();
}
function wzPrecioSet(v) { WZ.precio = Math.round(v); renderCotizar(); }
function wzCant(d) { WZ.cant = Math.max(1, (WZ.cant || 1) + d); WZ.precio = WZ.precio; renderCotizar(); }
function wzReiniciar() { WZ = wzNuevo(); renderCotizar(); }
onLive('wzprecio', v => { WZ.precio = normNum(v); wzPintarTotal(); persistSoon(); });
onLive('wzcant', v => { WZ.cant = Math.max(1, Math.round(normNum(v) || 1)); wzPintarTotal(); persistSoon(); });
onLive('wznombre', v => { WZ.nombre = v; persistSoon(); });
onLive('wzmedida', v => { WZ.medida = v; persistSoon(); });
onLive('wzextra', (v, el, id) => { if (WZ.extras[id]) WZ.extras[id].monto = normNum(v); wzPintarTotal(); persistSoon(); });
onLive('wzcliente', v => { WZ.cliente = v; persistSoon(); });
onLive('wztel', v => { WZ.tel = v; persistSoon(); });
onLive('wznotas', v => { WZ.notas = v; persistSoon(); });
onLive('wzbusca', v => { WZ.busca = v; wzPintarBusca(); });

function wzDone(etq, valor, paso) {
  return `<div class="card tight" style="display:flex;justify-content:space-between;align-items:center;gap:10px">
    <div style="min-width:0"><div class="flbl" style="margin:0">${etq}</div><b>${esc(valor)}</b></div>
    <button class="btn xs ghost" onclick="wzVolver('${paso}')">Cambiar</button></div>`;
}
function wzBuscaHTML() {
  const q = (WZ.busca || '').trim().toLowerCase();
  if (!q) return '';
  const hits = REFS.filter(r => (r.nombre + ' ' + r.cat + ' ' + r.variante).toLowerCase().includes(q)).slice(0, 8);
  return hits.length ? hits.map(r => `<button class="chip" onclick="WZ.cat='${esc(r.cat)}';WZ.mat=${r.mat ? `'${esc(r.mat)}'` : "''"};WZ.busca='';wzPickRef('${r.id}')"><b>${esc(refNombre(r))}</b><i>${refPrecioTxt(r)}</i></button>`).join('')
    : '<div class="hint">Nada parecido. Elige una categoría o “Otro trabajo”.</div>';
}
function wzPintarBusca() { const el = $('#wzBusca'); if (el) el.innerHTML = wzBuscaHTML(); }
function wzPintarTotal() {
  const el = $('#wzTotal'); if (!el) return;
  const t = wzTotal(), u = wzUnit(), r = wzRef();
  const ant = t * CFG.anticipoPct / 100;
  const mayoreoOn = r && r.mayoreo && r.desde && WZ.cant >= r.desde && WZ.precio == null;
  el.innerHTML = `
    <div class="lbl" style="margin:0">Total · ${WZ.cant} pza${WZ.cant > 1 ? 's' : ''}${wzExtrasTotal() ? ' + extras' : ''}</div>
    <div style="font-size:30px;font-weight:850;letter-spacing:-1px">${mxn(t)}</div>
    <div class="meta" style="margin-top:2px">${mxn(u)} por pieza${wzExtrasTotal() ? ' · extras ' + mxn(wzExtrasTotal()) : ''} · adelanto ${CFG.anticipoPct}%: ${mxn(ant)}</div>
    ${mayoreoOn ? `<div class="hint" style="color:var(--ok-t)">Precio de mayoreo aplicado (desde ${r.desde} piezas).</div>` : ''}
    ${r && r.mayoreo && r.desde && WZ.cant < r.desde && WZ.cant >= r.desde - 5 ? `<div class="hint">Con ${r.desde} piezas aplica mayoreo: ${mxn(r.mayoreo)} por pieza.</div>` : ''}`;
}

function renderCotizar() {
  const box = $('#cotWizard'); if (!box) return;
  const h = [];
  const r = wzRef();
  /* 1 · qué */
  if (!WZ.cat && !WZ.libre) {
    h.push(`<div class="card"><label>1 · ¿Qué te piden?</label>
      <input class="inp" placeholder="Buscar: botella, letrero, llavero, esfera…" data-live="wzbusca" value="${esc(WZ.busca || '')}" autocomplete="off">
      <div class="chips" id="wzBusca" style="margin-top:8px">${wzBuscaHTML()}</div>
      <div class="chips" style="margin-top:10px">
        ${wzCats().map(c => `<button class="chip" onclick="wzCat('${esc(c)}')"><b>${esc(c)}</b><i>${REFS.filter(x => x.cat === c).length}</i></button>`).join('')}
        <button class="chip" onclick="wzCat('__libre')"><b>Otro trabajo</b><i>precio libre</i></button>
      </div></div>`);
  } else {
    h.push(wzDone('Qué', WZ.libre ? 'Otro trabajo' : WZ.cat, 'cat'));
  }
  /* 2 · material (solo si la categoría tiene más de uno) */
  if (WZ.cat) {
    const mats = wzMats();
    if (mats.length > 1 && !WZ.mat) {
      h.push(`<div class="card"><label>2 · ¿En qué material?</label><div class="chips">
        ${mats.map(m => `<button class="chip" onclick="wzMat('${esc(m)}')"><b>${esc(m)}</b></button>`).join('')}
        <button class="chip" onclick="wzMat('Otro')"><b>Otro</b></button></div></div>`);
    } else if (mats.length > 1 && WZ.mat) {
      h.push(wzDone('Material', WZ.mat, 'mat'));
    }
    /* 3 · referencia */
    const needsMat = mats.length > 1 && !WZ.mat;
    if (!needsMat) {
      if (!wzListo()) {
        const refs = wzRefs();
        h.push(`<div class="card"><label>3 · ¿Cuál se parece?</label>
          <p class="hint" style="margin:0 0 8px">Son solo referencias de tu lista. Si no coincide, elige “Algo distinto”.</p>
          <div style="display:grid;gap:8px">
          ${refs.map(x => `<button class="pcard" style="text-align:left;cursor:pointer" onclick="wzPickRef('${x.id}')">
            <div class="sp" style="min-width:0"><div class="nm">${esc(refNombre(x))}</div>
            <div class="ds">${[x.mat, x.medida].filter(Boolean).map(esc).join(' · ') || '&nbsp;'}</div></div>
            <div class="pr">${refPrecioTxt(x)}</div></button>`).join('')}
          <button class="pcard" style="text-align:left;cursor:pointer" onclick="wzSinRef()"><div class="sp"><div class="nm">Algo distinto</div>
            <div class="ds">Tú pones el nombre y el precio</div></div></button></div></div>`);
      } else if (r || WZ.sinRef) {
        h.push(wzDone('Referencia', r ? refNombre(r) : 'Algo distinto', 'ref'));
      }
    }
  }
  /* 4 · detalle, extras, cantidad y precio */
  if (wzListo()) {
    const ex = wzExtrasAplican();
    h.push(`<div class="card"><label>${WZ.libre ? '2' : '4'} · Detalle</label>
      <input class="inp" placeholder="Nombre del trabajo" value="${esc(WZ.nombre)}" data-live="wznombre" aria-label="Nombre del trabajo">
      <div style="margin-top:8px"><input class="inp" placeholder="Medida o tamaño (opcional)" value="${esc(WZ.medida)}" data-live="wzmedida" aria-label="Medida"></div>
      ${ex.length ? `<div class="flbl" style="margin-top:12px">Extras</div><div class="chips">
        ${ex.map(x => `<button class="chip ${WZ.extras[x.id] && WZ.extras[x.id].on ? 'on' : ''}" onclick="wzExtra('${x.id}')"><b>${esc(x.nombre)}</b>${x.monto ? `<i>${mxn(x.monto)}</i>` : ''}</button>`).join('')}</div>
        ${ex.filter(x => WZ.extras[x.id] && WZ.extras[x.id].on).map(x => `<div class="frow" style="margin-top:6px"><div class="k">${esc(x.nombre)}</div>
          <input class="inp" type="number" inputmode="decimal" data-dec="0" data-min="0" data-live="wzextra:${x.id}" value="${WZ.extras[x.id].monto || ''}" placeholder="$" style="max-width:120px;text-align:right"></div>`).join('')}` : ''}
    </div>`);
    const chips = [];
    if (r) {
      if (r.precio != null) chips.push(['Lista ' + mxn(r.precio), r.precio]);
      if (r.precioMax) chips.push(['Hasta ' + mxn(r.precioMax), r.precioMax]);
      if (r.mayoreo) chips.push(['Mayoreo ' + mxn(r.mayoreo), r.mayoreo]);
      if (r.base) chips.push(['Cliente base ' + mxn(r.base), r.base]);
    }
    h.push(`<div class="card"><label>${WZ.libre ? '3' : '5'} · Cantidad y precio</label>
      <div class="frow"><div class="k">Cantidad</div><div class="row" style="gap:6px">
        <button class="btn xs ghost" onclick="wzCant(-1)">−</button>
        <input class="inp" id="wzCantIn" type="number" inputmode="numeric" data-live="wzcant" data-dec="0" data-min="1" min="1" value="${WZ.cant}" style="text-align:center;padding:9px">
        <button class="btn xs ghost" onclick="wzCant(1)">+</button></div></div>
      <label style="margin-top:12px">Precio por pieza</label>
      <input class="inp" type="number" inputmode="decimal" data-dec="0" data-min="0" data-live="wzprecio" value="${WZ.precio != null ? WZ.precio : (wzSugerido() ?? '')}" placeholder="$ por pieza" style="font-size:20px;font-weight:850" aria-label="Precio por pieza">
      ${chips.length ? `<div class="chips" style="margin-top:8px">${chips.map(([t, v]) => `<button class="chip" onclick="wzPrecioSet(${v})">${t}</button>`).join('')}</div>` : ''}
      ${r && r.nota ? `<div class="hint">${esc(r.nota)}</div>` : ''}
    </div>
    <div class="card hi"><div id="wzTotal"></div></div>
    <div class="card"><label>Para quién</label>
      <div class="grid2">
        <input class="inp" placeholder="Cliente" value="${esc(WZ.cliente)}" data-live="wzcliente" aria-label="Cliente">
        <input class="inp" placeholder="Teléfono / FB" value="${esc(WZ.tel)}" data-live="wztel" aria-label="Teléfono"></div>
      <div style="margin-top:9px"><input class="inp" placeholder="Notas (opcional)" value="${esc(WZ.notas)}" data-live="wznotas" aria-label="Notas"></div>
      <div class="btns" style="margin-top:12px">
        <button class="btn primary" onclick="guardarCotizacion()">${ico('save')} Guardar cotización</button>
        <div class="btns two">
          <button class="btn ghost" onclick="copiarMensaje()">${ico('clipboard')} Copiar mensaje</button>
          <button class="btn ghost" onclick="imprimirCot()">${ico('printer')} Imprimir</button></div>
        <button class="btn sm ghost" onclick="wzReiniciar()">Empezar de nuevo</button>
      </div>
      <div class="help"><span class="i">${ico('bulb')}</span><span>Cotizar <b>no</b> es vender. Guarda y da seguimiento; el pedido se abre cuando el cliente acepta.</span></div>
    </div>`);
  }
  box.innerHTML = h.join('');
  wzPintarTotal();
  persistSoon();
}
/** arma una cotización (guardada o por guardar) desde el asistente */
function cotDesdeWZ(id) {
  const t = wzTotal();
  const extras = Object.entries(WZ.extras).filter(([, e]) => e.on).map(([k, e]) => ({ nombre: (EXTRAS.find(x => x.id === k) || {}).nombre || k, monto: +e.monto || 0 }));
  return {
    id: id || 'ECM-NUEVA', modelId: 'libre', nombre: wzNombre(), cat: WZ.cat || 'Otro', material: WZ.mat || '',
    medida: WZ.medida, refId: WZ.refId || null, extras, extrasTotal: wzExtrasTotal(),
    cant: Math.max(1, WZ.cant || 1), precioUnit: wzUnit(), total: t, piso: 0, dims: {}, acabados: {},
    cliente: WZ.cliente || 'Cliente de Facebook', tel: WZ.tel || '—', notas: WZ.notas,
    estado: WZ.estado, autor: SESION, fecha: hoyKey(), vigencia: addDias(10), canal: 'Facebook'
  };
}
function guardarCotizacion() {
  if (!wzNombre().trim()) return toast('Ponle nombre al trabajo');
  if (!(wzUnit() > 0)) return toast('Pon el precio por pieza');
  const cot = cotDesdeWZ('ECM-' + (1062 + COTS.length));
  COTS.unshift(cot);
  WZ = wzNuevo();
  persist();
  if (SYNC === 'online') { setSync('pending', 'Guardando…'); setTimeout(() => setSync('online', 'Cotización ' + cot.id + ' sincronizada'), 1000); }
  else setSync(SYNC, 'Guardada en el teléfono · pendiente de subir');
  toast('Cotización ' + cot.id + ' guardada · estado ' + cot.estado);
  go('cotizaciones');
}

/* =========================================================
   PRECIOS · tablas editables (referencias y extras)
   ========================================================= */
function renderProdCatalogo() {
  const cats = [...new Set(REFS.map(r => r.cat))];
  $('#prodBody').innerHTML = `<div class="card">
    <h2><span>${ico('cube')}</span> Referencias de precio <span class="n">${REFS.length}</span></h2>
    <p class="hint" style="margin:0 0 10px">Es tu lista de precios. No calcula nada: al cotizar, la app te muestra la más parecida y tú decides el precio. Edita, agrega o borra lo que quieras.</p>
    <div class="btns" style="margin-bottom:10px"><button class="btn primary" onclick="editRef()">${ico('plus')} Nueva referencia</button></div>
    ${cats.map(c => `<div class="sec-t">${esc(c)}</div>${REFS.filter(r => r.cat === c).map(r => `
      <div class="pcard" style="cursor:pointer" onclick="editRef('${r.id}')">
        <div class="sp" style="min-width:0"><div class="nm">${esc(refNombre(r))}</div>
          <div class="ds">${[r.mat, r.medida, r.mayoreo ? 'mayoreo ' + mxn(r.mayoreo) + (r.desde ? ' desde ' + r.desde : '') : '', r.base ? 'base ' + mxn(r.base) : ''].filter(Boolean).map(esc).join(' · ') || 'toca para editar'}</div></div>
        <div class="pr">${refPrecioTxt(r)}</div></div>`).join('')}`).join('')}
  </div>`;
}
function editRef(id) {
  const r = id ? refById(id) : { cat: '', nombre: '', mat: '', medida: '', variante: '', precio: null, precioMax: null, mayoreo: null, desde: null, base: null, nota: '' };
  const n = v => v == null ? '' : v;
  const f = (k, l, v, ph, num) => `<div class="fld"><label>${l}</label><input class="inp" id="er_${k}" ${num ? 'type="number" inputmode="decimal"' : ''} value="${esc(String(n(v)))}" placeholder="${ph || ''}"></div>`;
  openSheet(`<h2 style="margin-top:0">${id ? 'Editar referencia' : 'Nueva referencia'}</h2>
    <datalist id="erCats">${wzCats().map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <div class="fld"><label>Categoría</label><input class="inp" id="er_cat" list="erCats" value="${esc(r.cat)}" placeholder="Ej. Letreros"></div>
    ${f('nombre', 'Nombre', r.nombre, 'Ej. Letrero para fiestas')}
    ${f('variante', 'Variante (opcional)', r.variante, 'Sencillo, doble, pintado…')}
    <div class="grid2">${f('mat', 'Material', r.mat, 'MDF, Acrílico…')}${f('medida', 'Medida', r.medida, '30x50 cm')}</div>
    <div class="grid2">${f('precio', 'Precio', r.precio, '$', 1)}${f('precioMax', 'Precio hasta', r.precioMax, '$ (si es rango)', 1)}</div>
    <div class="grid3">${f('mayoreo', 'Mayoreo', r.mayoreo, '$', 1)}${f('desde', 'Desde pzas', r.desde, '#', 1)}${f('base', 'Cliente base', r.base, '$', 1)}</div>
    ${f('nota', 'Nota', r.nota, 'Algo que quieras recordar')}
    <div class="btns"><button class="btn primary" onclick="guardarRef('${id || ''}')">${ico('save')} Guardar</button>
      ${id ? `<button class="btn ghost" onclick="borrarRef('${id}')">Borrar</button>` : ''}
      <button class="btn sm ghost" onclick="closeSheet()">Cancelar</button></div>`);
}
function guardarRef(id) {
  const g = k => ($('#er_' + k).value || '').trim();
  const num = k => { const v = g(k); return v === '' ? null : normNum(v); };
  if (!g('nombre')) return toast('Ponle nombre');
  if (!g('cat')) return toast('Elige o escribe una categoría');
  const nuevo = { cat: g('cat'), nombre: g('nombre'), variante: g('variante'), mat: g('mat'), medida: g('medida'),
    precio: num('precio'), precioMax: num('precioMax'), mayoreo: num('mayoreo'), desde: num('desde'), base: num('base'), nota: g('nota') };
  if (id) {
    const r = refById(id), antes = refPrecioTxt(r);
    Object.assign(r, nuevo);
    if (antes !== refPrecioTxt(r)) HIST.unshift({ id: 'H-' + (32 + HIST.length), fecha: hoyKey(), tipo: 'referencia', nombre: refNombre(r), antes, despues: refPrecioTxt(r), autor: SESION, contar: true });
  } else {
    REFS.push({ id: 'r' + Date.now().toString(36), ...nuevo });
  }
  persist(); closeSheet(); render(); toast('Referencia guardada');
}
function borrarRef(id) {
  REFS = REFS.filter(r => r.id !== id);
  persist(); closeSheet(); render(); toast('Referencia borrada');
}
function renderProdNuevo() {
  $('#prodBody').innerHTML = `<div class="card">
    <h2><span>${ico('plus')}</span> Extras <span class="n">${EXTRAS.length}</span></h2>
    <p class="hint" style="margin:0 0 10px">Conceptos que se suman al trabajo (instalación, LED, pintado…). Sin categorías, aparecen siempre; con categorías, solo en esas. Con monto en $0 lo pones al cotizar.</p>
    <div class="btns" style="margin-bottom:10px"><button class="btn primary" onclick="editExtra()">${ico('plus')} Nuevo extra</button></div>
    ${EXTRAS.map(x => `<div class="pcard" style="cursor:pointer" onclick="editExtra('${x.id}')">
      <div class="sp"><div class="nm">${esc(x.nombre)}</div><div class="ds">${x.cats.length ? esc(x.cats.join(', ')) : 'Aparece en todo'}</div></div>
      <div class="pr">${x.monto ? mxn(x.monto) : 'a elegir'}</div></div>`).join('')}
  </div>`;
}
function editExtra(id) {
  const x = id ? EXTRAS.find(e => e.id === id) : { nombre: '', monto: 0, cats: [] };
  openSheet(`<h2 style="margin-top:0">${id ? 'Editar extra' : 'Nuevo extra'}</h2>
    <div class="fld"><label>Nombre</label><input class="inp" id="ex_nombre" value="${esc(x.nombre)}"></div>
    <div class="fld"><label>Monto por defecto ($, 0 = lo pongo al cotizar)</label><input class="inp" id="ex_monto" type="number" inputmode="decimal" value="${x.monto || ''}"></div>
    <div class="fld"><label>Aparece solo en estas categorías (separadas por coma; vacío = todas)</label><input class="inp" id="ex_cats" value="${esc(x.cats.join(', '))}" placeholder="${esc(wzCats().slice(0, 3).join(', '))}"></div>
    <div class="btns"><button class="btn primary" onclick="guardarExtra('${id || ''}')">${ico('save')} Guardar</button>
      ${id ? `<button class="btn ghost" onclick="borrarExtra('${id}')">Borrar</button>` : ''}
      <button class="btn sm ghost" onclick="closeSheet()">Cancelar</button></div>`);
}
function guardarExtra(id) {
  const nombre = $('#ex_nombre').value.trim(); if (!nombre) return toast('Ponle nombre');
  const o = { nombre, monto: normNum($('#ex_monto').value) || 0, cats: $('#ex_cats').value.split(',').map(s => s.trim()).filter(Boolean) };
  if (id) Object.assign(EXTRAS.find(e => e.id === id), o); else EXTRAS.push({ id: 'x' + Date.now().toString(36), ...o });
  persist(); closeSheet(); render(); toast('Extra guardado');
}
function borrarExtra(id) { EXTRAS = EXTRAS.filter(e => e.id !== id); persist(); closeSheet(); render(); toast('Extra borrado'); }
Object.assign(window, { wzCat, wzMat, wzPickRef, wzSinRef, wzVolver, wzExtra, wzPrecioSet, wzCant, wzReiniciar,
  editRef, guardarRef, borrarRef, editExtra, guardarExtra, borrarExtra, cotDesdeWZ });
