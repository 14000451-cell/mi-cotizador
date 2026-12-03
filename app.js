/* =========================================================
   El Cubo de Madera · PWA de cotizaciones, pedidos y cobros
   Solo front-end · datos de ejemplo en memoria · es-MX · MXN
   ========================================================= */
'use strict';

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mxn = n => '$' + Math.round(n).toLocaleString('es-MX');
const mxn2 = n => '$' + (Math.round(n * 100) / 100).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r10 = n => Math.round(n / 10) * 10;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ahora = () => new Date();
const newId = p => p + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_L = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

/** fecha → 'YYYY-MM-DD' (por día, nunca por hora: la entrega se cumple "al término del día") */
const key = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const hoyKey = () => key(new Date());
function addDias(n, desde) { const d = new Date(desde || new Date()); d.setDate(d.getDate() + n); return key(d); }
const _addDias = (n, desde) => { const d = new Date(desde || new Date()); d.setDate(d.getDate() + n); return key(d); };
const fCorta = k => { if (!k) return '—'; const [y, m, d] = k.split('-'); return `${d} ${MESES[+m - 1]}`; };
const fLarga = k => { if (!k) return '—'; const [y, m, d] = k.split('-'); return `${+d} de ${MESES_L[+m - 1].toLowerCase()} de ${y}`; };
const fSemana = k => { const d = new Date(k + 'T12:00:00'); return DIAS[d.getDay()]; };
const diaCorto = k => `${DIAS[new Date(k + 'T12:00:00').getDay()]} ${fCorta(k)}`;
const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
const relativo = k => {
  const d = diasEntre(hoyKey(), k);
  if (d === 0) return 'hoy';
  if (d === 1) return 'mañana';
  if (d === -1) return 'ayer';
  return d > 0 ? `en ${d} días` : `hace ${Math.abs(d)} días`;
};
const relTs = ts => {
  const min = Math.round((Date.now() - ts.getTime()) / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} d`;
};
const hhmm = ts => `${String(ts.getHours()).padStart(2, '0')}:${String(ts.getMinutes()).padStart(2, '0')}`;
const ico = (n, cls = 'ic') => `<svg class="${cls}"><use href="#i-${n}"/></svg>`;

/* =========================================================
   0 · ESCRITURA SEGURA, NORMALIZACIÓN Y PERSISTENCIA
   Regla de oro: mientras el usuario escribe NUNCA se vuelve a
   pintar el contenedor que tiene el input activo. Solo se
   actualizan totales/vistas previas por id.
   ========================================================= */
const normNum = v => {
  if (v === '' || v === null || v === undefined || v === '-') return 0;
  const n = parseFloat(String(v).replace(',', '.'));
  return isNaN(n) ? 0 : n;
};
const fmtVal = (n, dec) => dec === 0 ? String(Math.round(n)) : String(Math.round(n * 100) / 100);

/** Registro de campos con escritura en vivo (data-live="tipo:arg") */
const LIVE = {};
function onLive(kind, fn) { LIVE[kind] = fn; }
function liveVal(el) { return el.value; }

/* Un solo listener global: input = actualizar dependientes; change/blur = normalizar */
document.addEventListener('input', e => {
  const el = e.target.closest('[data-live]'); if (!el) return;
  const [kind, arg] = el.dataset.live.split(/:(.*)/s);
  const fn = LIVE[kind];
  if (fn) { try { fn(el.value, el, arg); } catch (err) { console.warn('live', kind, err); } }
});
function normalizarCampo(el) {
  if (!el || !el.dataset || el.dataset.live === undefined) return;
  if (el.type !== 'number' && !el.dataset.num) return;
  const dec = el.dataset.dec !== undefined ? +el.dataset.dec : 0;
  const min = el.dataset.min !== undefined ? +el.dataset.min : null;
  let n = normNum(el.value);
  if (min !== null && n < min) n = min;
  el.value = fmtVal(n, dec);
  const [kind, arg] = el.dataset.live.split(/:(.*)/s);
  if (LIVE[kind]) LIVE[kind](el.value, el, arg);
}
document.addEventListener('change', e => { const el = e.target.closest('[data-live]'); if (el) normalizarCampo(el); });
document.addEventListener('focusout', e => { const el = e.target.closest('[data-live]'); if (el) normalizarCampo(el); }, true);

/* ---------- campos en vivo de la marca y de la conexión ---------- */
onLive('marca', (v, el, campo) => {
  if (campo === 'notas') { MARCA.notas = v; }
  else { MARCA[campo] = v; }
  pintarMarca();
  if (typeof pintarTaller === 'function') pintarTaller();
  persistSoon();
});
onLive('nube', (v, el, campo) => {
  if (!window.CuboCloud) return;
  const c = window.CuboCloud.cfg;
  if (campo === 'url') c.url = v.trim();
  if (campo === 'key') c.key = v.trim();
  if (campo === 'taller') c.taller = v.trim();
  c.enabled = !!(c.url && c.key && /^https?:\/\//.test(c.url));
});

/* ---------- persistencia local (no se pierde al recargar) ---------- */
const LS_KEY = 'elcubo.v3';
const PERSIST_KEYS = ['CFG', 'MODELS', 'COTS', 'PEDS', 'COBROS', 'PERDIDAS', 'HIST', 'Trabajadores', 'FORMS', 'OPCIONES_FORM', 'HIST_VENTAS'];
let ULTIMO_GUARDADO = null;
/** arma el documento completo (se guarda local y se sube a la nube) */
function snapshot() {
  return {
    v: 4, ts: Date.now(),
    CFG, MODELS, COTS, PEDS, COBROS, PERDIDAS, HIST, TRABAJADORES, FORMS, OPCIONES_FORM, HIST_VENTAS,
    MARCA, SESION, DEV_MODE, DRAFT: DRAFT || null
  };
}
function persist(desdeNube) {
  const data = snapshot();
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
    ULTIMO_GUARDADO = new Date();
    marcarGuardado();
  } catch (e) { console.warn('No se pudo guardar', e); }
  /* cola → nube (si está configurada) */
  if (!desdeNube && window.CuboCloud) {
    try { window.CuboCloud.enqueue(data, 'cambio'); } catch (e) { }
  }
}
/** aplica un snapshot (local o remoto) sin pisar la escritura en curso */
function aplicarSnapshot(d, origen) {
  if (!d) return false;
  if (d.CFG) Object.assign(CFG, d.CFG);
  if (Array.isArray(d.MODELS) && d.MODELS.length) MODELS = d.MODELS;
  if (Array.isArray(d.COTS)) COTS = d.COTS;
  if (Array.isArray(d.PEDS)) PEDS = d.PEDS;
  if (Array.isArray(d.COBROS)) COBROS = d.COBROS;
  if (Array.isArray(d.PERDIDAS)) PERDIDAS = d.PERDIDAS;
  if (Array.isArray(d.HIST)) HIST = d.HIST;
  if (Array.isArray(d.TRABAJADORES) && d.TRABAJADORES.length) TRABAJADORES = d.TRABAJADORES;
  if (d.FORMS) Object.assign(FORMS, d.FORMS);
  if (d.OPCIONES_FORM) Object.assign(OPCIONES_FORM, d.OPCIONES_FORM);
  if (Array.isArray(d.HIST_VENTAS)) HIST_VENTAS = d.HIST_VENTAS;
  if (d.MARCA) Object.assign(MARCA, d.MARCA);
  if (d.SESION) SESION = d.SESION;
  if (typeof d.DEV_MODE === 'boolean') DEV_MODE = d.DEV_MODE;
  if (d.DRAFT && origen !== 'nube') DRAFT = Object.assign(DRAFT || {}, d.DRAFT);
  if (d.MARCA && d.MARCA.tema) setTema(d.MARCA.tema, false);
  if (document.body) document.body.classList.toggle('dev', DEV_MODE);
  try { pintarMarca(); } catch (e) { }
  try { render(); } catch (e) { }
  return true;
}
let __pT = null;
function marcarGuardado() {
  const el = document.getElementById('saveStamp');
  if (!el) return;
  const d = new Date();
  el.textContent = 'Guardado ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  el.dataset.ok = '1';
}
function persistSoon() { clearTimeout(__pT); __pT = setTimeout(persist, 250); }
function cargarLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY); if (!raw) return false;
    const d = JSON.parse(raw); if (!d || (d.v !== 3 && d.v !== 4)) return false;
    return aplicarSnapshot(d, 'local');
  } catch (e) { return false; }
}
function borrarLocal() {
  localStorage.removeItem(LS_KEY);
  ULTIMO_GUARDADO = null;
  toast('Datos locales borrados · recargando…');
  setTimeout(() => location.reload(), 700);
}
function exportarJSON() {
  const data = snapshot();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'el-cubo-respaldo-' + hoyKey() + '.json';
  a.click();
  toast('Respaldo descargado');
}
function importarJSON(input) {
  const f = input.files && input.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const d = JSON.parse(rd.result);
      localStorage.setItem(LS_KEY, JSON.stringify({ ...d, v: 3 }));
      toast('Respaldo importado · recargando…');
      setTimeout(() => location.reload(), 700);
    } catch (e) { toast('El archivo no es un respaldo válido'); }
  };
  rd.readAsText(f);
}

/* =========================================================
   1 · CONFIGURACIÓN DEL TALLER (editable en Ajustes)
   ========================================================= */
let DEV_MODE = false;
/* Identidad del taller: nombre, subtítulo, logo y contacto.
   Se edita en Ajustes → Taller y se refleja en encabezado, cotización y documentos. */
let MARCA = {
  nombre: 'El Cubo de Madera',
  equipo: 'Corte láser · SLP',
  logo: '',            // dataURL de la imagen o '' = ícono por defecto
  telefono: '',
  correo: '',
  notas: 'Anticipo del 50% para iniciar. Saldo contra entrega. Precios en pesos mexicanos.',
  tema: 'cyan'
};
const TEMAS = {
  cyan: { nombre: 'Oscuro cyan', desc: 'Glassmorphism cyan, el de siempre', meta: '#04121a' },
  grafito: { nombre: 'Oscuro grafito', desc: 'Alto contraste con acento ámbar', meta: '#0e0f12' },
  claro: { nombre: 'Claro taller', desc: 'Legible a pleno sol, para exterior', meta: '#f4f2ec' }
};
const CFG = {
  horasMes: 160,
  laserMin: 3.5,     // $ por minuto de láser
  tarifaHora: 180,   // $ por hora de trabajo
  merma: 8,          // % merma de material
  margen: 45,        // % margen objetivo
  minimo: 60,        // cobro mínimo por pieza
  redondeo: 10,
  exp: 1.40,         // exponente de la curva de medidas
  anticipoPct: 50,   // % de adelanto para iniciar
  avisosDia: 5       // tope de avisos al día
};
const MATERIALES = { MDF: 8, Triplay: 10, Acrílico: 18, Pino: 11, Cedro: 15 };
const FORMAS = ['Recta', 'Corazón', 'Hexágono', 'Redonda', 'Onda', 'Otra'];
const COLORES = ['Natural', 'Blanco', 'Negro', 'Natural + color', 'Café', 'Verde', 'Rojo', 'Dorado'];

/* =========================================================
   2 · MODELOS DE PRODUCTO (con lógica de medidas)
   Un modelo sirve para cualquier tamaño: no se crea un
   producto por cada medida.
   ========================================================= */
let MODELS = [
  {
    id: 'caja-botella', nombre: 'Caja para botella', cat: 'Caja', tipo: 'vol', baseVol: 4480, precio: 380,
    dims: [{ k: 'alto', l: 'Alto', d: 32 }, { k: 'ancho', l: 'Ancho', d: 10 }, { k: 'largo', l: 'Largo', d: 14 }],
    acabados: { pintado: 0.30, vinil: 0.22, grabado: 0.18, doble: 0.55, color: 0.15, capas: 0.15 },
    nota: 'Para botellas de 750 ml y 1 L. Tapa corrediza opcional.'
  },
  {
    id: 'caja-tapa', nombre: 'Caja con tapa', cat: 'Caja', tipo: 'vol', baseVol: 3000, precio: 420,
    dims: [{ k: 'largo', l: 'Largo', d: 20 }, { k: 'ancho', l: 'Ancho', d: 15 }, { k: 'alto', l: 'Alto', d: 10 }],
    acabados: { pintado: 0.30, vinil: 0.22, grabado: 0.18, doble: 0.55, color: 0.15, capas: 0.15 },
    nota: 'Caja con tapa machihembrada. La más pedida para regalo.'
  },
  {
    id: 'caja-sin', nombre: 'Caja sin tapa', cat: 'Caja', tipo: 'vol', baseVol: 3000, precio: 330,
    dims: [{ k: 'largo', l: 'Largo', d: 20 }, { k: 'ancho', l: 'Ancho', d: 15 }, { k: 'alto', l: 'Alto', d: 10 }],
    acabados: { pintado: 0.30, vinil: 0.22, grabado: 0.18, color: 0.15, capas: 0.15 },
    nota: 'Sin tapa, para canastas y organizadores.'
  },
  {
    id: 'charola', nombre: 'Charola', cat: 'Charola', tipo: 'vol', baseVol: 2400, precio: 280,
    dims: [{ k: 'largo', l: 'Largo', d: 30 }, { k: 'ancho', l: 'Ancho', d: 20 }, { k: 'alto', l: 'Alto', d: 4 }],
    acabados: { pintado: 0.30, vinil: 0.22, grabado: 0.18, color: 0.15 },
    nota: 'Charola de servicio o base para centro de mesa.'
  },
  {
    id: 'desayunador', nombre: 'Desayunador', cat: 'Desayunador', tipo: 'vol', baseVol: 8750, precio: 590,
    dims: [{ k: 'largo', l: 'Largo', d: 35 }, { k: 'ancho', l: 'Ancho', d: 25 }, { k: 'alto', l: 'Alto', d: 10 }],
    acabados: { pintado: 0.30, vinil: 0.22, grabado: 0.18, doble: 0.55, color: 0.15 },
    nota: 'Bandeja con divisiones para desayuno a domicilio.'
  },
  {
    id: 'caja-forma', nombre: 'Caja con forma', cat: 'Caja', tipo: 'vol', baseVol: 3240, precio: 390,
    dims: [{ k: 'largo', l: 'Largo', d: 18 }, { k: 'ancho', l: 'Ancho', d: 18 }, { k: 'alto', l: 'Alto', d: 10 }],
    acabados: { pintado: 0.30, vinil: 0.22, grabado: 0.18, doble: 0.55, color: 0.15, capas: 0.15 },
    nota: 'Corazón, hexágono, redonda… la forma se define en el seguimiento.'
  },
  {
    id: 'letrero', nombre: 'Letrero', cat: 'Letrero', tipo: 'lado', base: 50, precio: 250,
    dims: [{ k: 'alto', l: 'Alto', d: 30 }, { k: 'ancho', l: 'Ancho', d: 50 }],
    acabados: { pintado: 0.30, vinil: 0.22, grabado: 0.18, doble: 0.55, color: 0.12 },
    nota: 'Se cobra por el lado mayor. Ideal para negocios y eventos.'
  },
  {
    id: 'llavero', nombre: 'Llavero', cat: 'Llavero', tipo: 'lado', base: 6, precio: 60,
    dims: [{ k: 'alto', l: 'Alto', d: 6 }, { k: 'ancho', l: 'Ancho', d: 4 }],
    acabados: { grabado: 0.18, doble: 0.55, color: 0.12 },
    nota: 'Ideal por volumen. El grabado del logo ya va incluido en el modelo.'
  },
  {
    id: 'adorno', nombre: 'Adorno', cat: 'Adorno', tipo: 'lado', base: 12, precio: 90,
    dims: [{ k: 'alto', l: 'Alto', d: 12 }, { k: 'ancho', l: 'Ancho', d: 12 }],
    acabados: { pintado: 0.30, grabado: 0.18, color: 0.15 },
    nota: 'Figuras de temporada (navidad, día del amor, etc.).'
  }
];
const modelById = id => MODELS.find(m => m.id === id) || MODELS[0];

/* =========================================================
   3 · FORMULARIOS POR TIPO (qué se pregunta en seguimiento)
   ========================================================= */
const CAMPOS_LBL = {
  dims: 'Medidas', variante: 'Sencilla / Personalizada', acabado: 'Acabado sencillo',
  color: 'Color', material: 'Material', grabado: '¿Lleva grabado?', grabadoTexto: 'Qué lleva el grabado',
  forma: 'Forma de la caja', led: 'Luz LED', dobleCapa: 'Doble capa', capas: 'Número de capas',
  vinil: 'Vinil de color', pintado: 'Pintado', argolla: 'Argolla / cordón'
};
let FORMS = {
  Caja: { dims: 1, variante: 1, acabado: 1, color: 1, material: 1, grabado: 1, grabadoTexto: 1, forma: 1, led: 0, dobleCapa: 0, capas: 0, vinil: 0, pintado: 0, argolla: 0 },
  Charola: { dims: 1, variante: 1, acabado: 1, color: 1, material: 1, grabado: 1, grabadoTexto: 1, forma: 0, led: 0, dobleCapa: 0, capas: 0, vinil: 0, pintado: 0, argolla: 0 },
  Desayunador: { dims: 1, variante: 1, acabado: 1, color: 1, material: 1, grabado: 1, grabadoTexto: 1, forma: 0, led: 0, dobleCapa: 0, capas: 0, vinil: 0, pintado: 0, argolla: 0 },
  Letrero: { dims: 1, variante: 1, acabado: 1, color: 1, material: 1, grabado: 1, grabadoTexto: 1, forma: 0, led: 1, dobleCapa: 1, capas: 0, vinil: 1, pintado: 1, argolla: 0 },
  Llavero: { dims: 1, variante: 1, acabado: 1, color: 1, material: 1, grabado: 1, grabadoTexto: 1, forma: 0, led: 0, dobleCapa: 1, capas: 0, vinil: 0, pintado: 0, argolla: 1 },
  Adorno: { dims: 1, variante: 1, acabado: 1, color: 1, material: 1, grabado: 1, grabadoTexto: 1, forma: 0, led: 0, dobleCapa: 0, capas: 0, vinil: 0, pintado: 1, argolla: 0 }
};
/* Los campos base de un formulario (siempre: cliente, trabajador, fechas) */
const OPCIONES_FORM = {
  materiales: ['MDF', 'Triplay', 'Acrílico'],
  formas: FORMAS,
  colores: COLORES,
  acabados: ['Natural', 'Barniz', 'Color']
};

/* =========================================================
   4 · TRABAJADORES
   ========================================================= */
let TRABAJADORES = [
  { id: 'ID-01', nombre: 'Ana Ruiz', rol: 'Admin · cotiza', activo: true },
  { id: 'ID-02', nombre: 'Luis Márquez', rol: 'Taller · corte', activo: true },
  { id: 'ID-03', nombre: 'Karla Domínguez', rol: 'Pintura · acabados', activo: true }
];
let SESION = 'ID-01';
const yo = () => TRABAJADORES.find(t => t.id === SESION) || TRABAJADORES[0];
const trab = id => TRABAJADORES.find(t => t.id === id) || { id: id || '—', nombre: 'Sin asignar', rol: '' };
const idTag = (id, cy) => `<span class="idtag ${cy ? 'cy' : ''}">${esc(id)}</span>`;
const quien = (id, extra = '') => `${idTag(id)} <span>${esc(trab(id).nombre)}${extra ? ' · ' + esc(extra) : ''}</span>`;

/* =========================================================
   5 · DATOS DE EJEMPLO
   ========================================================= */
const HOY = new Date();
const D = n => addDias(n);

/* --- cotizaciones (cotizar no es vender) --- */
let COTS = [
  {
    id: 'ECM-1061', modelId: 'letrero', cant: 1, precioUnit: 250, total: 250, piso: 170,
    dims: { alto: 30, ancho: 50 }, acabados: { pintado: false, grabado: true, vinil: false, doble: false },
    cliente: 'Mariana López', tel: '444 123 4567', notas: 'Logo de su negocio, ya lo mandó en PDF.',
    estado: 'Seguimiento', autor: 'ID-01', fecha: D(-2), vigencia: D(8), canal: 'Facebook'
  },
  {
    id: 'ECM-1060', modelId: 'caja-tapa', cant: 2, precioUnit: 420, total: 840, piso: 300,
    dims: { largo: 20, ancho: 15, alto: 10 }, acabados: { pintado: true, grabado: false },
    cliente: 'Carlos Méndez', tel: '444 987 6543', notas: 'Para regalo de aniversario.',
    estado: 'En espera', autor: 'ID-01', fecha: D(-1), vigencia: D(9), canal: 'Facebook'
  },
  {
    id: 'ECM-1059', modelId: 'llavero', cant: 20, precioUnit: 60, total: 1140, piso: 520,
    dims: { alto: 6, ancho: 4 }, acabados: { grabado: true },
    cliente: 'Brenda Soto', tel: '444 555 1212', notas: '20 llaveros con logo del café.',
    estado: 'Pendiente', autor: 'ID-02', fecha: D(-3), vigencia: D(7), canal: 'Facebook'
  },
  {
    id: 'ECM-1058', modelId: 'caja-forma', cant: 1, precioUnit: 390, total: 390, piso: 250,
    dims: { largo: 18, ancho: 18, alto: 10 }, acabados: { pintado: true }, forma: 'Corazón',
    cliente: 'Dulcería La Esquina', tel: '444 222 9090', notas: 'Caja con forma de corazón.',
    estado: 'Solo registro', autor: 'ID-01', fecha: D(-5), vigencia: D(5), canal: 'Mostrador'
  },
  {
    id: 'ECM-1057', modelId: 'desayunador', cant: 1, precioUnit: 590, total: 590, piso: 410,
    dims: { largo: 35, ancho: 25, alto: 10 }, acabados: { pintado: false },
    cliente: 'Jorge Ramírez', tel: '444 777 3030', notas: 'Quería 12 desayunadores al mes.',
    estado: 'Perdida', motivo: 'Muy caro', autor: 'ID-02', fecha: D(-9), vigencia: D(-2), canal: 'Facebook'
  },
  {
    id: 'ECM-1056', modelId: 'charola', cant: 4, precioUnit: 280, total: 1064, piso: 640,
    dims: { largo: 30, ancho: 20, alto: 4 }, acabados: { pintado: true, vinil: true },
    cliente: 'Eventos Gala', tel: '444 666 8888', notas: 'Charolas para evento del 12 de diciembre.',
    estado: 'Aceptada', autor: 'ID-01', fecha: D(-12), vigencia: D(-3), canal: 'WhatsApp'
  }
];

/* --- pedidos: solo trabajos aceptados, con seguimiento --- */
let PEDS = [
  {
    id: 'PED-204', cotId: 'ECM-1056', modelId: 'charola', cant: 4, total: 1064,
    cliente: 'Eventos Gala', tel: '444 666 8888',
    trabajador: 'ID-03', asignadoPor: 'ID-01',
    variante: 'Sencilla', dims: { largo: 30, ancho: 20, alto: 4 },
    acabado: 'Color', color: 'Natural + color', material: 'MDF', grabado: false, grabadoTexto: '',
    etapa: 2, fechaInicio: D(-6), fechaEntrega: D(0),   // ← vence HOY: alerta roja
    entregado: false, liquidado: false, cobrado: 0, perdida: 0,
    historial: [{ ts: Date.now() - 6 * 86400000, txt: 'Pedido creado desde ECM-1056', autor: 'ID-01' }]
  },
  {
    id: 'PED-203', cotId: 'ECM-1053', modelId: 'caja-botella', cant: 1, total: 380,
    cliente: 'Florería Azalea', tel: '444 101 2020',
    trabajador: 'ID-02', asignadoPor: 'ID-01',
    variante: 'Personalizada', dims: { alto: 32, ancho: 10, largo: 14 },
    material: 'Triplay', grabado: true, grabadoTexto: '“Para Mamá” + hojas', forma: 'Recta',
    etapa: 1, fechaInicio: D(-3), fechaEntrega: D(1),    // ← mañana: aviso 24 h
    entregado: false, liquidado: false, cobrado: 190, perdida: 0,
    historial: [{ ts: Date.now() - 3 * 86400000, txt: 'Pedido creado · adelanto 50%', autor: 'ID-01' }]
  },
  {
    id: 'PED-202', cotId: 'ECM-1050', modelId: 'letrero', cant: 2, total: 800,
    cliente: 'Papelería Central', tel: '444 111 2020',
    trabajador: 'ID-02', asignadoPor: 'ID-01',
    variante: 'Sencilla', dims: { alto: 40, ancho: 70 },
    acabado: 'Natural', color: 'Natural', material: 'MDF', grabado: true, grabadoTexto: 'Papelería Central', led: false, dobleCapa: false,
    etapa: 3, fechaInicio: D(-8), fechaEntrega: D(2),
    entregado: false, liquidado: false, cobrado: 400, perdida: 0,
    historial: [{ ts: Date.now() - 8 * 86400000, txt: 'Pedido creado', autor: 'ID-01' }]
  },
  {
    id: 'PED-200', cotId: 'ECM-1044', modelId: 'adorno', cant: 30, total: 2550,
    cliente: 'Escuela Benito Juárez', tel: '444 909 1212',
    trabajador: 'ID-03', asignadoPor: 'ID-02',
    variante: 'Sencilla', dims: { alto: 12, ancho: 12 },
    acabado: 'Color', color: 'Rojo', material: 'MDF', grabado: false,
    etapa: 4, fechaInicio: D(-18), fechaEntrega: D(-4), entregado: true, fechaEntregaReal: D(-4),
    liquidado: true, cobrado: 2550, perdida: 0,
    historial: [{ ts: Date.now() - 4 * 86400000, txt: 'Entregado y liquidado · cumplió en fecha', autor: 'ID-03' }]
  },
  {
    id: 'PED-199', cotId: 'ECM-1041', modelId: 'caja-tapa', cant: 3, total: 1260,
    cliente: 'Óptica Visión', tel: '444 808 4040',
    trabajador: 'ID-02', asignadoPor: 'ID-01',
    variante: 'Personalizada', dims: { largo: 22, ancho: 18, alto: 9 },
    material: 'Acrílico', grabado: true, grabadoTexto: 'Óptica Visión', forma: 'Recta',
    etapa: 4, fechaInicio: D(-14), fechaEntrega: D(-1), entregado: true, fechaEntregaReal: D(0),
    liquidado: false, cobrado: 1000, perdida: 0,   // entregado hoy con saldo → adeudo
    historial: [{ ts: Date.now() - 2 * 86400000, txt: 'Entregado hoy · quedó saldo', autor: 'ID-02' }]
  },
  {
    id: 'PED-198', cotId: 'ECM-1040', modelId: 'llavero', cant: 20, total: 1140,
    cliente: 'Café Central', tel: '444 303 5050',
    trabajador: 'ID-02', asignadoPor: 'ID-01',
    variante: 'Sencilla', dims: { alto: 6, ancho: 4 },
    acabado: 'Natural', color: 'Natural', material: 'MDF', grabado: true, grabadoTexto: 'Logo Café Central', argolla: true,
    etapa: 4, fechaInicio: D(-12), fechaEntrega: D(-9), entregado: true, fechaEntregaReal: D(-9),
    liquidado: true, cobrado: 1140, perdida: 0,
    historial: [{ ts: Date.now() - 9 * 86400000, txt: 'Entregado a tiempo y liquidado', autor: 'ID-02' }]
  }
];

/* --- cobros (ventas y anticipos). Solo dinero que entró --- */
let COBROS = [
  { id: 'C-410', fecha: D(0), cliente: 'Florería Azalea', pedId: 'PED-203', tipoProducto: 'Caja para botella', concepto: 'Adelanto 50%', monto: 190, metodo: 'Efectivo', autor: 'ID-01' },
  { id: 'C-409', fecha: D(-1), cliente: 'Papelería Central', pedId: 'PED-202', tipoProducto: 'Letrero', concepto: 'Adelanto 50%', monto: 400, metodo: 'Transferencia', autor: 'ID-01' },
  { id: 'C-408', fecha: D(-2), cliente: 'Óptica Visión', pedId: 'PED-199', tipoProducto: 'Caja con tapa', concepto: 'Cobro parcial', monto: 1000, metodo: 'Transferencia', autor: 'ID-02' },
  { id: 'C-407', fecha: D(-4), cliente: 'Escuela Benito Juárez', pedId: 'PED-200', tipoProducto: 'Adorno', concepto: 'Liquidación 30 adornos', monto: 2550, metodo: 'Transferencia', autor: 'ID-03' },
  { id: 'C-406', fecha: D(-6), cliente: 'Eventos Gala', pedId: 'PED-204', tipoProducto: 'Charola', concepto: 'Adelanto 50%', monto: 532, metodo: 'Efectivo', autor: 'ID-01' },
  { id: 'C-405', fecha: D(-9), cliente: 'Mariana López', pedId: '', tipoProducto: 'Letrero', concepto: 'Venta de mostrador', monto: 250, metodo: 'Efectivo', autor: 'ID-01' },
  { id: 'C-404', fecha: D(-11), cliente: 'Brenda Soto', pedId: '', tipoProducto: 'Llavero', concepto: 'Venta directa 20 pzas', monto: 1140, metodo: 'Transferencia', autor: 'ID-02' },
  { id: 'C-403', fecha: D(-13), cliente: 'Café Central', pedId: '', tipoProducto: 'Charola', concepto: 'Venta directa 6 pzas', monto: 1680, metodo: 'Transferencia', autor: 'ID-01' }
];
/* --- ventas de meses anteriores (para total del año y temporadas) --- */
let HIST_VENTAS = [
  { mes: 1, monto: 8400 }, { mes: 2, monto: 11200 }, { mes: 3, monto: 9600 },
  { mes: 4, monto: 7800 }, { mes: 5, monto: 10400 }, { mes: 6, monto: 8900 },
  { mes: 7, monto: 7200 }, { mes: 8, monto: 9800 }, { mes: 9, monto: 12600 },
  { mes: 10, monto: 14800 }, { mes: 11, monto: 18200 }
];
/* --- pérdidas (opcional, no regla) --- */
let PERDIDAS = [
  { id: 'P-22', fecha: D(-7), motivo: 'Material dañado', desc: 'Plancha de MDF con humedad, no se pudo usar', monto: 480, autor: 'ID-02', pedId: '' },
  { id: 'P-21', fecha: D(-16), motivo: 'Trabajo rehecho', desc: 'Grabado mal alineado en 3 cajas con tapa', monto: 350, autor: 'ID-03', pedId: 'PED-199' }
];
/* --- historial de precios --- */
let HIST = [
  { id: 'H-31', fecha: D(-1), tipo: 'producto', nombre: 'Letrero · precio base', antes: '$240', despues: '$250', autor: 'ID-01', contar: true },
  { id: 'H-30', fecha: D(-2), tipo: 'fórmula', nombre: 'Margen objetivo', antes: '40%', despues: '45%', autor: 'ID-01', contar: true },
  { id: 'H-29', fecha: D(-4), tipo: 'producto', nombre: 'Caja con tapa · precio base', antes: '$400', despues: '$420', autor: 'ID-02', contar: true },
  { id: 'H-28', fecha: D(-8), tipo: 'fórmula', nombre: 'Costo por minuto de láser', antes: '$3.20', despues: '$3.50', autor: 'ID-02', contar: true },
  { id: 'H-27', fecha: D(-10), tipo: 'descartado', nombre: 'Prueba de margen 60%', antes: '45%', despues: '60%', autor: 'ID-01', contar: false }
];
/* --- bitácora de avisos atendidos --- */
let AVISOS_VISTOS = [];

/* =========================================================
   6 · MOTOR DE PRECIOS
   ========================================================= */
function factorCurva(cm, base) {
  if (!cm || cm <= 0) return 0;
  if (cm <= base) return Math.pow(cm / base, CFG.exp * 0.82);
  return Math.pow(cm / base, CFG.exp);
}
function volumen(dims) {
  const v = Object.values(dims || {}).map(x => +x || 0);
  const [a = 0, b = 0, c = 0] = v;
  return Math.max(1, a * b * c);
}
/** Precio por pieza: depende del modelo, las medidas y los acabados. NUNCA de la cantidad. */
function precioPieza(model, dims, acabados) {
  const m = typeof model === 'string' ? modelById(model) : model;
  const ac = acabados || {};
  let factor;
  if (m.tipo === 'vol') {
    factor = Math.pow(volumen(dims) / m.baseVol, 0.68);
  } else {
    const mayor = Math.max(...Object.values(dims || {}).map(Number).filter(n => n > 0), 1);
    factor = factorCurva(mayor, m.base);
  }
  let mods = 1;
  Object.keys(ac).forEach(k => {
    if (ac[k] && m.acabados[k]) mods += m.acabados[k];
  });
  return { unit: m.precio * factor * mods, factor, mods, model: m };
}
/** Costo real (piso) con los ajustes del taller */
function costoPieza(model, dims, acabados) {
  const m = typeof model === 'string' ? modelById(model) : model;
  const ac = acabados || {};
  const vol = m.tipo === 'vol' ? volumen(dims) : 0;
  const meq = vol ? 2.7 * Math.cbrt(vol) : Math.max(...Object.values(dims || {}).map(Number).filter(n => n > 0), 1) * 0.9;
  const dm2 = vol ? 6 * Math.pow(Math.cbrt(vol), 2) / 100 : Math.pow(0.62 * meq, 2) / 100;
  const material = dm2 * (MATERIALES[m.material || 'MDF'] || 9) * 0.71 * (ac.vinil ? 1.15 : 1) * (1 + CFG.merma / 100);
  const minLaser = 0.28 * meq + 4 + (ac.doble ? 6 : 0) + (ac.grabado ? 4 : 0) + (ac.capas ? (ac.capas - 2) * 6 : 0);
  const minMano = 0.30 * meq + 2 + (ac.pintado ? 8 : 0) + (ac.doble ? 5 : 0) + (ac.color ? 4 : 0);
  const laser = minLaser * CFG.laserMin;
  const mano = (minMano / 60) * CFG.tarifaHora;
  const costo = material + laser + mano;
  return { material, laser, mano, costo, piso: r10(costo), minLaser, minMano };
}
/** Cotización completa: el total no altera el precio por pieza */
function calcCot(draft) {
  const m = modelById(draft.modelId);
  const { unit, factor, mods } = precioPieza(m, draft.dims, draft.acabados);
  const c = costoPieza(m, draft.dims, draft.acabados);
  const cant = Math.max(1, +(draft.cant || 1));
  const descVol = cant >= 50 ? 0.18 : cant >= 20 ? 0.12 : cant >= 10 ? 0.08 : cant >= 5 ? 0.05 : 0;
  const unitFinal = draft.precioManual ?? r10(Math.max(unit, CFG.minimo));
  const unitCobro = r10(unitFinal * (1 - descVol));
  const total = r10(unitCobro * cant);
  return {
    model: m, factor, mods, unitBase: unit, precioPieza: unitFinal, descVol,
    precioPiezaConDescuento: unitCobro, cant, total, costo: c,
    piso: c.piso, bajoPiso: unitFinal < c.piso,
    margen: unitFinal > 0 ? Math.round(((unitFinal - c.costo) / unitFinal) * 100) : 0
  };
}

/* =========================================================
   7 · BORRADOR DE COTIZACIÓN
   ========================================================= */
function draftNuevo(modelId) {
  const m = modelById(modelId);
  const dims = {};
  m.dims.forEach(d => dims[d.k] = d.d);
  return {
    modelId: m.id, dims, acabados: {}, cant: 1, forma: 'Recta',
    cliente: '', tel: '', notas: '', precioManual: null, estado: 'En espera'
  };
}
let DRAFT = draftNuevo('letrero');

/* =========================================================
   8 · NAVEGACIÓN Y UI BASE
   ========================================================= */
let TAB = 'cotizar';
const TABS = ['cotizar', 'cotizaciones', 'productos', 'pedidos', 'dinero'];
function pintarMini() {
  const box = document.getElementById('miniPrice'); if (!box) return;
  const card = document.querySelector('#cotResultado .card.hi[data-total]');
  const activo = document.getElementById('s-cotizar') && document.getElementById('s-cotizar').classList.contains('on');
  if (!card || !activo) { box.classList.remove('on'); box.innerHTML = ''; return; }
  box.innerHTML = '<div class="mpin"><span>' + ico('calc') + 'Total</span><b>' + mxn(+card.dataset.total) + '</b></div>';
  box.classList.add('on');
}
/* ---------- tema ---------- */
function setTema(t, avisar) {
  const tema = TEMAS[t] ? t : 'cyan';
  MARCA.tema = tema;
  document.documentElement.setAttribute('data-theme', tema);
  const meta = document.getElementById('metaTheme');
  if (meta) meta.setAttribute('content', TEMAS[tema].meta);
  $$('.theme-opt').forEach(b => b.classList.toggle('on', b.dataset.tema === tema));
  persist();
  if (avisar) toast('Tema: ' + TEMAS[tema].nombre);
  return tema;
}
function temaActual() { return MARCA.tema || 'cyan'; }

/* ---------- marca ---------- */
const LOGO_SVG_DEFECTO = `<svg class="logo" viewBox="0 0 40 40" aria-hidden="true">
  <path d="M20 4 35 12v16L20 36 5 28V12z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M5 12l15 8 15-8M20 20v16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M12 8.5 27 16.5" stroke="var(--accent-line)" stroke-width="1.6"/></svg>`;
function logoHTML(clase) {
  if (MARCA.logo) return `<img src="${MARCA.logo}" alt="" class="${clase || 'logo-img'}">`;
  return `<span class="${clase || 'logo'}">${LOGO_SVG_DEFECTO}</span>`;
}
function pintarMarca() {
  const n = document.getElementById('brandNombre');
  const s = document.getElementById('brandSub');
  const l = document.getElementById('brandLogo');
  if (n) n.textContent = MARCA.nombre || 'Mi taller';
  if (s) s.textContent = MARCA.equipo || '';
  if (l) l.innerHTML = logoHTML();
  document.title = (MARCA.nombre || 'Mi taller') + ' · Cotizaciones, pedidos y cobros';
  const mp = document.querySelector('link[rel="manifest"]');
  if (mp) { /* el manifest conserva el nombre base; el título y la marca se actualizan aquí */ }
  document.querySelectorAll('[data-marca-nombre]').forEach(el => { el.textContent = MARCA.nombre; });
  document.querySelectorAll('[data-marca-logo]').forEach(el => {
    el.innerHTML = MARCA.logo ? `<img src="${MARCA.logo}" alt="${esc(MARCA.nombre)}" style="max-width:100%;max-height:100%;object-fit:contain">` : LOGO_SVG_DEFECTO;
  });
  document.querySelectorAll('[data-marca-equipo]').forEach(el => { el.textContent = MARCA.equipo || ''; });
  document.querySelectorAll('[data-marca-tel]').forEach(el => { el.textContent = MARCA.telefono || ''; });
  document.querySelectorAll('[data-marca-notas]').forEach(el => { el.textContent = MARCA.notas || ''; });
}
let __logoTmp = null;
function setMarca(campo, valor) {
  if (!(campo in MARCA)) return;
  MARCA[campo] = valor;
  pintarMarca();
  persistSoon();
}
/** carga una imagen (archivo o cámara) y la guarda como dataURL optimizada */
function cargarLogo(input) {
  const file = input && input.files && input.files[0];
  if (!file) return;
  if (!/^image\//.test(file.type)) return toast('Elige una imagen (PNG, JPG o SVG)');
  if (file.size > 6 * 1024 * 1024) return toast('La imagen es muy grande (máx. 6 MB)');
  const reader = new FileReader();
  reader.onload = () => {
    const src = String(reader.result);
    if (/^data:image\/svg/.test(file.type) || /^data:image\/svg/.test(src)) {
      MARCA.logo = src; __logoTmp = src; pintarMarca(); pintarTaller(); persist(); return;
    }
    const img = new Image();
    img.onload = () => {
      const max = 320;
      const esc = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.max(32, Math.round(img.width * esc));
      cv.height = Math.max(32, Math.round(img.height * esc));
      const ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      MARCA.logo = cv.toDataURL('image/png');
      __logoTmp = MARCA.logo;
      pintarMarca(); pintarTaller(); persist();
      toast('Logo actualizado');
    };
    img.onerror = () => toast('No se pudo leer la imagen');
    img.src = src;
  };
  reader.readAsDataURL(file);
}
function quitarLogo() {
  MARCA.logo = ''; __logoTmp = null;
  pintarMarca(); pintarTaller(); persist();
  toast('Logo por defecto');
}
function setLogoDesde(input) { /* compat */ cargarLogo(input); }

function go(tab) {
  TAB = tab;
  $$('.screen').forEach(s => s.classList.remove('on'));
  const el = $('#s-' + tab);
  if (el) el.classList.add('on');
  $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const mp = $('#miniPrice'); if (mp) mp.style.display = tab === 'cotizar' ? '' : 'none';
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  render();
}
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(window.__tt); window.__tt = setTimeout(() => t.classList.remove('on'), 2600);
}
function closeSheet() { $('#sheet').classList.remove('on'); }
function openSheet(html) {
  $('#sheetIn').innerHTML = '<div class="grab"></div>' + html;
  $('#sheet').classList.add('on');
  $('#sheetIn').scrollTop = 0;
}

/* sincronización simulada */
let SYNC = 'online';
function setSync(s, msg) {
  SYNC = s;
  const p = $('#syncPill'); if (!p) return;
  p.dataset.s = s;
  const corto = window.innerWidth < 430;
  const nube = window.CuboCloud && window.CuboCloud.cfg && window.CuboCloud.cfg.enabled;
  const pend = (window.CuboCloud && window.CuboCloud.pendingCount) || 0;
  $('#syncTxt').textContent = s === 'online'
    ? (nube ? 'En línea' : 'Local')
    : s === 'offline'
      ? (navigator.onLine ? 'Local' : 'Sin conexión')
      : (corto ? (pend ? 'Por subir ' + pend : 'Por subir') : 'Pendiente de subir' + (pend ? ' · ' + pend : ''));
  if (msg) toast(msg);
}
function syncTap() {
  const C = window.CuboCloud;
  if (!C) return;
  if (!C.cfg.enabled) {
    toast('Solo local · conecta Supabase en Ajustes → Nube');
    go('ajustes'); setAjustes('nube');
    return;
  }
  if (!navigator.onLine) { setSync('offline'); return toast('Sin conexión · se guarda en el teléfono'); }
  if (C.pendingCount) { C.flush().then(() => toast(C.lastError ? 'No se pudo subir: ' + C.lastError : 'Cambios subidos')); }
  else { C.flush(); toast('Todo sincronizado'); }
  persistSoon();
}

/* =========================================================
   9 · AVISOS Y ALERTAS
   Regla de entrega: se cumple si se entrega ANTES DEL FIN DEL DÍA
   de la fecha de entrega. Nunca se compara por horas.
   ========================================================= */
/** genera la lista de avisos pendientes (entregas, adelantos, cobros, adeudos, pérdidas) */
function avisos() {
  const out = [];
  const hoy = hoyKey();
  PEDS.forEach(p => {
    if (p.entregado) return;
    const dias = diasEntre(hoy, p.fechaEntrega);
    const falta = p.total - p.cobrado;
    /* entrega hoy sin entregar → ALERTA ROJA */
    if (dias === 0) {
      out.push({
        id: 'A-' + p.id + '-hoy', nivel: 'red', icono: 'alert', pedId: p.id, tipo: 'entrega-hoy',
        txt: `${p.id} · ${p.cliente}: la entrega es HOY y aún no se marca como entregado`,
        corto: `Entrega HOY · ${p.id}`, accion: 'Entregar o reagendar'
      });
    }
    /* 24 h antes */
    if (dias === 1) {
      out.push({
        id: 'A-' + p.id + '-24', nivel: 'amber', icono: 'clock', pedId: p.id, tipo: 'entrega-24',
        txt: `${p.id} · ${p.cliente}: entrega mañana (${fCorta(p.fechaEntrega)})`,
        corto: `Entrega mañana · ${p.id}`, accion: 'Preparar'
      });
    }
    /* sin adelanto no se inicia */
    if (p.cobrado <= 0 && dias > 0 && dias <= 3) {
      out.push({
        id: 'A-' + p.id + '-ant', nivel: 'amber', icono: 'cash', pedId: p.id, tipo: 'adelanto',
        txt: `${p.id} · ${p.cliente}: sin adelanto registrado, el trabajo no inicia`,
        corto: `Sin adelanto · ${p.id}`, accion: 'Registrar adelanto'
      });
    }
    /* saldo al entregar */
    if (p.entregado && falta > 0) {
      out.push({
        id: 'A-' + p.id + '-ade', nivel: 'red', icono: 'receipt', pedId: p.id, tipo: 'adeudo',
        txt: `${p.id} · ${p.cliente}: adeudo de ${mxn(falta)} por cobrar`,
        corto: `Adeudo ${mxn(falta)}`, accion: 'Cobrar'
      });
    }
  });
  const orden = { red: 0, amber: 1 };
  return out.sort((a, b) => orden[a.nivel] - orden[b.nivel]);
}
/** Avisos de hoy en formato de simulación: máximo 5, con minutos transcurridos */
function avisosHoy() {
  const base = avisos().slice(0, CFG.avisosDia);
  return base.map((a, i) => ({ ...a, ts: new Date(Date.now() - (i * 47 + 6) * 60000) }));
}
const alertaRoja = () => avisos().filter(a => a.nivel === 'red');

/* =========================================================
   10 · PEDIDOS: etapas, adelanto, entrega, liquidación
   ========================================================= */
const ETAPAS = ['En cola', 'Cortando', 'Pintando', 'Listo', 'Entregado'];
const etapaTxt = i => ETAPAS[Math.min(i, 4)];
const puedeAvanzar = p => p.entregado ? false : p.etapa < 3;
function logPed(p, txt) {
  p.historial = p.historial || [];
  p.historial.unshift({ ts: Date.now(), txt, autor: SESION });
}
function avanzarPedido(id) {
  const p = PEDS.find(x => x.id === id);
  if (!p || p.entregado) return;
  if (p.cobrado <= 0) {
    openSheet(`<h2 style="margin-top:0">Sin adelanto no se inicia</h2>
      <div class="notice amber">${ico('warning')}<span>El pedido <b>${p.id}</b> de ${esc(p.cliente)} no tiene ningún adelanto registrado. Registra el adelanto para poder mover el trabajo en el taller.</span></div>
      <div class="card tight" style="margin-top:12px">
        <div class="kv"><span>Total del pedido</span><b>${mxn(p.total)}</b></div>
        <div class="kv"><span>Adelanto sugerido (${CFG.anticipoPct}%)</span><b>${mxn(p.total * CFG.anticipoPct / 100)}</b></div>
      </div>
      <div class="btns two" style="margin-top:10px">
        <button class="btn ghost" onclick="closeSheet()">Después</button>
        <button class="btn primary" onclick="registrarAdelanto('${p.id}')">Registrar adelanto</button>
      </div>`);
    return;
  }
  if (p.etapa < 3) {
    p.etapa++;
    logPed(p, 'Avanzó a ' + etapaTxt(p.etapa));
    persist();
    toast('Etapa: ' + etapaTxt(p.etapa));
    render();
  }
}
function marcarEntregado(id) {
  const p = PEDS.find(x => x.id === id);
  openSheet(`<h2 style="margin-top:0">Marcar como entregado</h2>
    <p class="hint">Al entregar se apaga la alerta del pedido y la venta entra al mes. Puedes dejar el cobro en “adeudo”.</p>
    <div class="card tight" style="margin-top:10px">
      <div class="kv"><span>Pedido</span><b>${p.id}</b></div>
      <div class="kv"><span>Cliente</span><b>${esc(p.cliente)}</b></div>
      <div class="kv"><span>Total</span><b>${mxn(p.total)}</b></div>
      <div class="kv"><span>Cobrado hasta hoy</span><b>${mxn(p.cobrado)}</b></div>
      <div class="kv tot"><span>Saldo</span><b style="color:${p.total - p.cobrado > 0 ? 'var(--bad-t)' : 'var(--ok-t)'}">${mxn(p.total - p.cobrado)}</b></div>
    </div>
    <div class="fld" style="margin-top:12px"><label>Cantidad cobrada al entregar</label>
      <input class="inp" id="entCobrado" type="number" inputmode="decimal" value="${Math.max(0, p.total - p.cobrado)}" style="font-size:20px;font-weight:850">
    </div>
    <div class="chips">
      <button class="chip" onclick="$('#entCobrado').value=${Math.max(0, p.total - p.cobrado)}">Cobrar todo el saldo</button>
      <button class="chip" onclick="$('#entCobrado').value=0">No cobrar (adeudo)</button>
    </div>
    <div class="btns two" style="margin-top:12px">
      <button class="btn ghost" onclick="closeSheet()">Cancelar</button>
      <button class="btn primary" onclick="confirmarEntrega('${p.id}')">Confirmar entrega</button>
    </div>`);
}
function confirmarEntrega(id) {
  const p = PEDS.find(x => x.id === id);
  const extra = Math.max(0, +($('#entCobrado').value || 0));
  const hoy = hoyKey();
  if (extra > 0) {
    p.cobrado += extra;
    COBROS.unshift({
      id: 'C-' + (411 + COBROS.length), fecha: hoy, cliente: p.cliente, pedId: p.id,
      tipoProducto: modelById(p.modelId).nombre, concepto: 'Cobro al entregar', monto: extra,
      metodo: 'Efectivo', autor: SESION
    });
  }
  p.entregado = true;
  p.etapa = 4;
  p.fechaEntregaReal = hoy;
  p.liquidado = p.cobrado >= p.total;
  const aTiempo = diasEntre(hoy, p.fechaEntrega) >= 0;
  logPed(p, `Entregado ${aTiempo ? 'en fecha' : 'con retraso'} · ${p.liquidado ? 'liquidado' : 'queda adeudo de ' + mxn(p.total - p.cobrado)}`);
  persist();
  closeSheet();
  render();
  if (p.liquidado) toast('Entregado y liquidado · venta registrada en el mes');
  else openSheet(`<h2 style="margin-top:0" style="color:var(--bad-t)">Queda como adeudo</h2>
    <div class="notice red">${ico('alert')}<span>${p.id} se entregó con <b>${mxn(p.total - p.cobrado)}</b> pendientes. La ficha del pedido queda marcada como <b>Adeudo</b> hasta que se cobre.</span></div>
    <div class="btns" style="margin-top:12px">
      <button class="btn primary" onclick="closeSheet();go('dinero');setDinTab('cob')">Registrar el cobro ahora</button>
      <button class="btn ghost" onclick="closeSheet()">Cerrar</button>
    </div>`);
}
function registrarAdelanto(id) {
  const p = PEDS.find(x => x.id === id);
  const sugerido = Math.round(p.total * CFG.anticipoPct / 100);
  openSheet(`<h2 style="margin-top:0">Registrar adelanto</h2>
    <p class="hint">Sin adelanto el trabajo no se puede iniciar en el taller.</p>
    <div class="fld" style="margin-top:10px"><label>Monto recibido</label>
      <input class="inp" id="antMonto" type="number" inputmode="decimal" value="${Math.max(0, sugerido)}" style="font-size:22px;font-weight:850">
    </div>
    <div class="chips">
      <button class="chip" onclick="$('#antMonto').value=${sugerido}">${CFG.anticipoPct}% · ${mxn(sugerido)}</button>
      <button class="chip" onclick="$('#antMonto').value=${p.total}">Liquidado · ${mxn(p.total)}</button>
    </div>
    <div class="fld" style="margin-top:10px"><label>Método</label>
      <select class="inp" id="antMet"><option>Efectivo</option><option>Transferencia</option><option>Tarjeta</option></select>
    </div>
    <div class="btns two" style="margin-top:10px">
      <button class="btn ghost" onclick="closeSheet()">Cancelar</button>
      <button class="btn primary" onclick="confirmarAdelanto('${p.id}')">Guardar adelanto</button>
    </div>`);
}
function confirmarAdelanto(id) {
  const p = PEDS.find(x => x.id === id);
  const monto = Math.max(0, +($('#antMonto').value || 0));
  if (!monto) return toast('Escribe el monto del adelanto');
  p.cobrado += monto;
  p.liquidado = p.cobrado >= p.total;
  COBROS.unshift({
    id: 'C-' + (411 + COBROS.length), fecha: hoyKey(), cliente: p.cliente, pedId: p.id,
    tipoProducto: modelById(p.modelId).nombre, concepto: 'Adelanto', monto,
    metodo: $('#antMet').value, autor: SESION
  });
  logPed(p, 'Adelanto de ' + mxn(monto) + ' registrado');
  persist();
  closeSheet(); render();
  toast('Adelanto registrado · ya puede iniciar el trabajo');
}
function reagendar(id) {
  const p = PEDS.find(x => x.id === id);
  openSheet(`<h2 style="margin-top:0">Reagendar entrega</h2>
    <div class="notice red">${ico('alert')}<span>La entrega de <b>${p.id}</b> es hoy y no se ha entregado. Si no alcanzas, reagenda para apagar la alerta y avisar al cliente.</span></div>
    <div class="fld" style="margin-top:12px"><label>Nueva fecha de entrega</label>
      <input class="inp" type="date" id="reaFecha" value="${addDias(2)}" style="font-size:17px;font-weight:750">
    </div>
    <div class="chips">
      <button class="chip" onclick="$('#reaFecha').value='${addDias(1)}'">Mañana</button>
      <button class="chip" onclick="$('#reaFecha').value='${addDias(2)}'">En 2 días</button>
      <button class="chip" onclick="$('#reaFecha').value='${addDias(5)}'">En 5 días</button>
    </div>
    <div class="fld" style="margin-top:10px"><label>Motivo (queda registrado)</label>
      <input class="inp" id="reaMotivo" placeholder="Ej. falta material, cliente no vino">
    </div>
    <div class="btns two" style="margin-top:10px">
      <button class="btn ghost" onclick="closeSheet()">Cancelar</button>
      <button class="btn primary" onclick="confirmarReagenda('${p.id}')">Reagendar</button>
    </div>`);
}
function confirmarReagenda(id) {
  const p = PEDS.find(x => x.id === id);
  const nf = $('#reaFecha').value;
  if (!nf) return toast('Elige la nueva fecha');
  p.fechaEntregaOriginal = p.fechaEntregaOriginal || p.fechaEntrega;
  p.fechaEntrega = nf;
  p.reagendado = (p.reagendado || 0) + 1;
  logPed(p, `Entrega reagendada a ${fCorta(nf)}${$('#reaMotivo').value ? ' · ' + $('#reaMotivo').value : ''}`);
  persist();
  closeSheet(); render();
  toast('Entrega reagendada al ' + fCorta(nf));
}
function cotizarASeguimiento(cotId) {
  const c = COTS.find(x => x.id === cotId);
  if (!c) return;
  const m = modelById(c.modelId);
  const campos = FORMS[m.cat] || FORMS.Caja;
  const form = {
    cliente: c.cliente || '', tel: c.tel || '',
    trabajador: SESION, asignadoPor: SESION,
    variante: 'Sencilla', acabados: c.acabados || {},
    acabado: 'Natural', color: 'Natural', material: 'MDF',
    grabado: !!(c.acabados && c.acabados.grabado), grabadoTexto: '', forma: c.forma || 'Recta',
    led: false, dobleCapa: false, capas: 2, vinil: false, pintado: false, argolla: false
  };
  openFill(c, form, campos, (nuevo) => {
    const ped = {
      id: 'PED-' + (205 + PEDS.length - 5), cotId: c.id, modelId: c.modelId, cant: c.cant, total: c.total,
      cliente: nuevo.cliente, tel: nuevo.tel, trabajador: nuevo.trabajador, asignadoPor: SESION,
      variante: nuevo.variante, dims: { ...c.dims }, ...nuevo,
      etapa: 0, fechaInicio: nuevo.fechaInicio, fechaEntrega: nuevo.fechaEntrega,
      entregado: false, liquidado: false, cobrado: 0, perdida: 0, historial: []
    };
    logPed(ped, 'Pedido creado desde cotización ' + c.id);
    PEDS.unshift(ped);
    persist();
    c.estado = 'Aceptada';
    c.pedId = ped.id;
    persist();
    closeSheet();
    go('pedidos');
    toast('Pedido ' + ped.id + ' creado · registra el adelanto para iniciar');
    setTimeout(() => verPedido(ped.id), 350);
  });
}

/* =========================================================
   11 · FORMULARIO DINÁMICO DE SEGUIMIENTO
   Pregunta solo lo que el tipo de producto necesita.
   ========================================================= */
function openFill(cot, form, campos, onSave) {
  const m = modelById(cot.modelId);
  const st = { ...form };
  if (!st.fechaInicio) st.fechaInicio = hoyKey();
  if (!st.fechaEntrega) st.fechaEntrega = addDias(5);
  window.__FILL = { cot, campos, onSave, state: st };
  renderFill();
}
/** cambio de valor: si es texto no repinta (evita perder el foco) */
function fillSet(k, v, repintar) {
  const F = window.__FILL; if (!F) return;
  F.state[k] = v;
  if (repintar !== false) renderFill();
}
/** cambios estructurales (interruptores, variante) sí repintan */
function fillToggle(k) {
  const F = window.__FILL; if (!F) return;
  F.state[k] = !F.state[k];
  renderFill();
}
onLive('fill', (v, el, k) => fillSet(k, v, false));
function renderFill() {
  const F = window.__FILL; if (!F) return;
  const { cot, campos, state } = F;
  const m = modelById(cot.modelId);
  const esPers = state.variante === 'Personalizada';
  const h = [];

  /* etapa 1 · cliente y responsable */
  h.push(`<h2 style="margin-top:0">Nuevo pedido · ${esc(m.nombre)}</h2>
    <p class="hint" style="margin:0 0 12px">Se abre el seguimiento solo porque el trabajo se aceptó. Llena estos datos una sola vez.</p>
    <div class="card tight"><label>Cliente</label>
      <div class="grid2">
        <input class="inp" id="fCliente" placeholder="Nombre del cliente" value="${esc(state.cliente)}" data-live="fill:cliente" aria-label="Cliente">
        <input class="inp" id="fTel" placeholder="Teléfono" value="${esc(state.tel)}" data-live="fill:tel" aria-label="Teléfono">
      </div>
      <label style="margin-top:10px">Trabajador asignado</label>
      <select class="inp" onchange="fillSet('trabajador',this.value)">
        ${TRABAJADORES.filter(t => t.activo).map(t => `<option value="${t.id}" ${state.trabajador === t.id ? 'selected' : ''}>${t.id} · ${esc(t.nombre)} — ${esc(t.rol)}</option>`).join('')}
      </select>
      <div class="help"><span class="i">${ico('users')}</span><span>Quien asigna queda registrado como <b>${esc(yo().id)} ${esc(yo().nombre)}</b>.</span></div>
    </div>`);

  /* etapa 2 · especificaciones dinámicas */
  const spec = [];
  if (campos.variante) {
    spec.push(`<div class="fld"><label>¿Cómo es la caja / pieza?</label>
      <div class="seg sm">
        <button class="${!esPers ? 'on' : ''}" onclick="fillSet('variante','Sencilla')">Sencilla</button>
        <button class="${esPers ? 'on' : ''}" onclick="fillSet('variante','Personalizada')">Personalizada</button>
      </div></div>`);
  }
  /* medidas: siempre del modelo, así no se duplican tamaños */
  if (campos.dims) {
    spec.push(`<div class="fld"><label>Medidas (cm) — vienen del modelo, se pueden ajustar</label>
      <div class="grid3">
        ${m.dims.map(d => `<div><span style="font-size:10.5px;color:var(--dim2);font-weight:750">${d.l}</span>
          <input class="inp" type="number" inputmode="decimal" value="${cot.dims[d.k]}" disabled style="padding:10px;font-size:15px;opacity:.85"></div>`).join('')}
      </div></div>`);
  }
  /* sencilla → acabado simple + color */
  if (!esPers && (campos.acabado || campos.color)) {
    if (campos.acabado) spec.push(`<div class="fld"><label>Acabado sencillo</label>
      <select class="inp" onchange="fillSet('acabado',this.value)">
        ${OPCIONES_FORM.acabados.map(a => `<option ${state.acabado === a ? 'selected' : ''}>${a}</option>`).join('')}
      </select></div>`);
    if (campos.color) spec.push(`<div class="fld"><label>Color</label>
      <select class="inp" onchange="fillSet('color',this.value)">
        ${OPCIONES_FORM.colores.map(c => `<option ${state.color === c ? 'selected' : ''}>${c}</option>`).join('')}
      </select></div>`);
  }
  /* personalizada → material, grabado y qué lleva, forma */
  if (esPers) {
    if (campos.material) spec.push(`<div class="fld"><label>Material</label>
      <div class="chips">${OPCIONES_FORM.materiales.map(x => `<button class="chip ${state.material === x ? 'on' : ''}" onclick="fillSet('material','${x}')">${x}</button>`).join('')}</div></div>`);
    if (campos.grabado) spec.push(`<div class="sw ${state.grabado ? 'on' : ''}" onclick="fillToggle('grabado')">
        <div class="tx"><b>¿Lleva grabado?</b><small>Texto, logo o dibujo quemado con láser</small></div><div class="tg"></div></div>`);
    if (campos.grabadoTexto && state.grabado) spec.push(`<div class="fld" style="margin-top:9px"><label>¿Qué lleva el grabado?</label>
        <input class="inp" placeholder="Ej. “Para Mamá” + hojas" value="${esc(state.grabadoTexto)}" data-live="fill:grabadoTexto" aria-label="Qué lleva el grabado"></div>`);
    if (campos.forma) spec.push(`<div class="fld" style="margin-top:9px"><label>Forma de la caja</label>
        <div class="chips">${OPCIONES_FORM.formas.map(f => `<button class="chip ${state.forma === f ? 'on' : ''}" onclick="fillSet('forma','${f}')">${f}</button>`).join('')}</div></div>`);
  }
  /* opciones extra que sí aplican al tipo (nunca LED en cajas) */
  const extras = [];
  if (campos.led) extras.push(`<div class="sw ${state.led ? 'on' : ''}" onclick="fillToggle('led')"><div class="tx"><b>Luz LED</b><small>Tira + fuente, +costo en el pedido</small></div><div class="tg"></div></div>`);
  if (campos.dobleCapa) extras.push(`<div class="sw ${state.dobleCapa ? 'on' : ''}" onclick="fillToggle('dobleCapa')"><div class="tx"><b>Doble capa</b><small>Dos pasadas y pegado</small></div><div class="tg"></div></div>`);
  if (campos.capas) extras.push(`<div class="fld" style="margin-top:9px"><label>Número de capas</label>
      <div class="row" style="gap:6px"><button class="btn xs ghost" onclick="fillSet('capas',Math.max(1,${state.capas - 1}))">−</button>
      <div class="inp" style="text-align:center;padding:9px">${state.capas}</div>
      <button class="btn xs ghost" onclick="fillSet('capas',${state.capas + 1})">+</button></div></div>`);
  if (campos.argolla) extras.push(`<div class="sw ${state.argolla ? 'on' : ''}" onclick="fillToggle('argolla')"><div class="tx"><b>Argolla / cordón</b><small>Para colgar</small></div><div class="tg"></div></div>`);
  if (extras.length) spec.push(`<div style="margin-top:4px">${extras.join('')}</div>`);

  h.push(`<div class="card tight" style="margin-top:10px"><label>Especificaciones del pedido</label>${spec.join('')}
    <div class="help"><span class="i">${ico('bulb')}</span><span>Para <b>${esc(m.cat)}</b> no se pregunta lo que no aplica: cada tipo tiene su propio formulario (editable en Ajustes → Formularios).</span></div>
  </div>`);

  /* etapa 3 · piezas y fechas */
  h.push(`<div class="card tight" style="margin-top:10px"><label>Piezas y fechas</label>
    <div class="grid2">
      <div><span style="font-size:10.5px;color:var(--dim2);font-weight:750">Cantidad de piezas</span>
        <input class="inp" type="number" min="1" value="${cot.cant}" disabled style="padding:10px;opacity:.85"></div>
      <div><span style="font-size:10.5px;color:var(--dim2);font-weight:750">Total del pedido</span>
        <input class="inp" value="${mxn(cot.total)}" disabled style="padding:10px;opacity:.85"></div>
    </div>
    <div class="grid2" style="margin-top:9px">
      <div><span style="font-size:10.5px;color:var(--dim2);font-weight:750">Fecha de inicio</span>
        <input class="inp" type="date" value="${state.fechaInicio || hoyKey()}" onchange="fillSet('fechaInicio',this.value)" style="padding:10px"></div>
      <div><span style="font-size:10.5px;color:var(--dim2);font-weight:750">Fecha de entrega</span>
        <input class="inp" type="date" value="${state.fechaEntrega || addDias(5)}" onchange="fillSet('fechaEntrega',this.value)" style="padding:10px"></div>
    </div>
    <div class="chips" style="margin-top:8px">
      ${[3, 5, 7, 10].map(d => `<button class="chip" onclick="fillSet('fechaEntrega','${addDias(d)}')">Entrega en ${d} días</button>`).join('')}
    </div>
    <div class="help"><span class="i">${ico('calendar')}</span><span>La entrega se cumple si se marca <b>antes del fin del día</b> de la fecha. No se mide en horas.</span></div>
  </div>
  <div class="btns" style="margin-top:12px">
    <button class="btn primary" onclick="guardarFill()">${ico('check')} Crear pedido</button>
    <button class="btn ghost" onclick="closeSheet()">Cancelar</button>
  </div>`);

  $('#sheetIn').innerHTML = '<div class="grab"></div>' + h.join('');
  $('#sheet').classList.add('on');
}
function guardarFill() {
  const F = window.__FILL; if (!F) return;
  const s = F.state;
  if (!s.cliente.trim()) return toast('Escribe el nombre del cliente');
  if (!s.fechaEntrega) return toast('Elige la fecha de entrega');
  F.onSave(s);
}

/* =========================================================
   12 · COTIZAR
   ========================================================= */
function renderCotCatalogo() {
  const q = ($('#cotBusca')?.value || '').toLowerCase();
  const list = MODELS.filter(m => (m.nombre + ' ' + m.cat).toLowerCase().includes(q));
  $('#cotCatalogo').className = 'chipcat';
  $('#cotCatalogo').innerHTML = list.map(m => {
    const dims = DRAFT.modelId === m.id ? DRAFT.dims : Object.fromEntries(m.dims.map(d => [d.k, d.d]));
    const acab = DRAFT.modelId === m.id ? DRAFT.acabados : {};
    const p = precioPieza(m, dims, acab).unit;
    return `<button class="chip ${DRAFT.modelId === m.id ? 'on' : ''}" onclick="pickModel('${m.id}')">
      <b>${esc(m.nombre)}</b><i>$${Math.round(p).toLocaleString('es-MX')}/pza</i></button>`;
  }).join('') || `<div class="hint">Sin resultados. Prueba con otra palabra o crea un modelo nuevo.</div>`;
}
function iconoCat(cat) {
  return ({ Caja: 'box', Charola: 'layers', Desayunador: 'layers', Letrero: 'sign', Llavero: 'key', Adorno: 'tree' })[cat] || 'cube';
}
function pickModel(id) {
  const keep = { cliente: DRAFT.cliente, tel: DRAFT.tel, notas: DRAFT.notas, cant: DRAFT.cant };
  DRAFT = { ...draftNuevo(id), ...keep };
  renderCotizar();
}
function hintMedidas() {
  const m = modelById(DRAFT.modelId);
  return m.tipo === 'vol'
    ? `Volumen de referencia: <b>${Math.round(volumen(DRAFT.dims)).toLocaleString('es-MX')} cm³</b> contra la base de ${m.dims.map(d => d.d).join('×')} cm (${m.baseVol.toLocaleString('es-MX')} cm³). El mismo modelo sirve para cualquier tamaño.`
    : `Se cobra por el <b>lado mayor</b>. La base del modelo es ${m.base} cm; cambiar la medida no crea un producto nuevo.`;
}
function renderCotMedidas() {
  const m = modelById(DRAFT.modelId);
  $('#cotMedidas').innerHTML = `<div class="${m.dims.length === 3 ? 'grid3' : 'grid2'}">
    ${m.dims.map(d => `<div><span class="flbl">${d.l} (cm)</span>
      <div class="nstep">
        <button type="button" class="nbtn" aria-label="menos" onclick="stepDim('${d.k}',-1)">−</button>
        <input class="inp nstep-in" type="number" inputmode="decimal" min="1" data-dec="0" data-min="1"
          value="${DRAFT.dims[d.k] ?? d.d}" data-live="dim:${d.k}" aria-label="${d.l}">
        <button type="button" class="nbtn" aria-label="más" onclick="stepDim('${d.k}',1)">+</button>
      </div></div>`).join('')}
  </div>`;
  $('#cotMedidasHint').innerHTML = m.tipo === 'vol'
    ? `Volumen de referencia: <b>${Math.round(volumen(DRAFT.dims)).toLocaleString('es-MX')} cm³</b> contra la base de ${m.dims.map(d => d.d).join('×')} cm (${m.baseVol.toLocaleString('es-MX')} cm³). El mismo modelo sirve para cualquier tamaño.`
    : `Se cobra por el <b>lado mayor</b>. La base del modelo es ${m.base} cm; cambiar la medida no crea un producto nuevo.`;
}
function renderCotAcabados() {
  const m = modelById(DRAFT.modelId);
  const aplica = Object.keys(m.acabados).filter(k => m.acabados[k]);
  const nombres = { pintado: 'Pintado', grabado: 'Grabado', vinil: 'Vinil', doble: 'Doble capa', color: 'Color', capas: 'Más capas' };
  $('#cotAcabados').innerHTML = aplica.length ? aplica.map(k =>
    `<div class="sw ${DRAFT.acabados[k] ? 'on' : ''}" onclick="togAcabado('${k}')">
      <div class="tx"><b>${nombres[k] || k}</b><small>+${Math.round(m.acabados[k] * 100)}% sobre el precio base</small></div><div class="tg"></div></div>`).join('')
    : `<div class="hint">Este modelo no tiene acabados opcionales.</div>`;
}
/** escritura en vivo de una medida: solo actualiza el resultado, nunca el input */
function setDim(k, v) {
  DRAFT.dims[k] = normNum(v);
  DRAFT.precioManual = null;
  renderCotResultado();
  const hint = $('#cotMedidasHint'); if (hint) hint.innerHTML = hintMedidas();
  persistSoon();
}
function stepDim(k, d) {
  const m = modelById(DRAFT.modelId);
  const def = (m.dims.find(x => x.k === k) || {}).d || 10;
  const paso = Math.max(1, Math.round(def * 0.1));
  const el = $('[data-live="dim:' + k + '"]');
  const nuevo = Math.max(1, normNum(el ? el.value : DRAFT.dims[k]) + d * paso);
  if (el) el.value = fmtVal(nuevo, 0);
  setDim(k, nuevo);
}
onLive('dim', (v, el, k) => setDim(k, v));
function togAcabado(k) { DRAFT.acabados[k] = !DRAFT.acabados[k]; renderCotAcabados(); renderCotResultado(); }
function stepCant(d) { setCant(Math.max(1, (DRAFT.cant || 1) + d)); }
function setCant(v, escribirEnInput) {
  DRAFT.cant = Math.max(1, Math.round(normNum(v) || 1));
  if (escribirEnInput) { const el = $('#cotCant'); if (el) el.value = DRAFT.cant; }
  renderCotResultado();
  persistSoon();
}
onLive('cant', v => setCant(v, false));
/* la tarjeta del precio editable NUNCA se reemplaza: el input conserva foco y cursor */
let __precioCard = null;
function ensurePrecioCard() {
  if (__precioCard && __precioCard.isConnected === false && __precioCard.parentNode) __precioCard = null;
  if (!__precioCard) {
    __precioCard = document.createElement('div');
    __precioCard.className = 'card';
    __precioCard.id = 'cotPrecioCard';
    __precioCard.innerHTML = `<label>Precio por pieza (editable)</label>
      <div class="row">
        <input class="inp" id="cotPrecioIn" type="number" inputmode="decimal" data-dec="0" data-min="0"
          data-live="precioManual" style="font-size:20px;font-weight:850" aria-label="Precio por pieza">
        <button class="btn sm ghost" style="width:auto" aria-label="Volver al precio calculado"
          onclick="DRAFT.precioManual=null;renderCotResultado(true)">${ico('undo')}</button>
      </div>
      <div class="chips" id="cotPrecioChips" style="margin-top:8px"></div>`;
  }
  return __precioCard;
}
function pintarPrecioCard(r) {
  const card = ensurePrecioCard();
  const inp = card.querySelector('#cotPrecioIn');
  const activo = document.activeElement === inp;
  const val = DRAFT.precioManual === null || DRAFT.precioManual === undefined
    ? Math.round(r.precioPieza) : fmtVal(DRAFT.precioManual, 0);
  if (!activo) inp.value = val;
  const chips = card.querySelector('#cotPrecioChips');
  const firma = [Math.round(r.piso), Math.round(r.precioPieza * 1.1), Math.round(r.precioPieza * 0.9)].join(',');
  if (chips.dataset.firma !== firma) {
    chips.dataset.firma = firma;
    chips.innerHTML = `
      <button class="chip" onclick="setPrecioManual(${Math.round(r.piso)})">Piso ${mxn(r.piso)}</button>
      <button class="chip" onclick="setPrecioManual(${Math.round(r.precioPieza * 1.1)})">+10%</button>
      <button class="chip" onclick="setPrecioManual(${Math.round(r.precioPieza * 0.9)})">−10%</button>`;
  }
  return card;
}
function renderCotResultado(restaurarFoco) {
  const r = calcCot(DRAFT);
  const m = r.model;
  const res = $('#cotResumen'), avs = $('#cotAviso'), cal = $('#cotCalc');
  if (res) res.innerHTML = `
    <div class="card hi" data-total="${r.total}">
      <div class="row" style="justify-content:space-between">
        <div class="lbl" style="margin:0">Precio por pieza</div>
        <span class="tag cy">${esc(m.nombre)}</span>
      </div>
      <div class="price"><span class="cur">$</span><span class="amt">${Math.round(r.precioPiezaConDescuento).toLocaleString('es-MX')}</span></div>
      <div class="meta" style="margin-top:4px">${m.dims.map(d => `<span>${d.l} ${DRAFT.dims[d.k]} cm</span>`).join(' · ')}</div>
      ${r.descVol ? `<div class="hint" style="color:var(--ok-t)">Descuento por volumen −${Math.round(r.descVol * 100)}% (${r.cant} piezas). Precio sin descuento: ${mxn(r.precioPieza)}</div>` : ''}
      <div class="divider"></div>
      <div class="row" style="justify-content:space-between;align-items:flex-end">
        <div>
          <div class="lbl" style="margin:0">Total · ${r.cant} pza${r.cant > 1 ? 's' : ''}</div>
          <div style="font-size:26px;font-weight:850;letter-spacing:-1px">${mxn(r.total)}</div>
        </div>
        <div style="text-align:right">
          <div class="lbl" style="margin:0">Adelanto ${CFG.anticipoPct}%</div>
          <div style="font-size:17px;font-weight:800;color:var(--warn-t)">${mxn(r.total * CFG.anticipoPct / 100)}</div>
        </div>
      </div>
      <p class="hint">El total cambia con la cantidad; el <b>precio por pieza se queda igual</b> (salvo el descuento por volumen, que se muestra aparte).</p>
    </div>`;
  if (avs) avs.innerHTML = r.bajoPiso
    ? `<div class="notice red">${ico('alert')}<span><b>Debajo del piso de costo (${mxn(r.piso)}).</b> Estás regalando ${mxn(r.piso - r.precioPieza)} por pieza.</span></div>` : '';
  if (cal) cal.innerHTML = `
    <div class="card">
      <h2><span>${ico('calc')}</span> Cómo se calculó</h2>
      <div class="kv"><span>Precio base del modelo</span><b>${mxn(m.precio)}</b></div>
      <div class="kv"><span>Factor de medidas</span><b>${r.factor.toFixed(3)}×</b></div>
      <div class="kv"><span>Modificadores por acabados</span><b>${r.mods.toFixed(2)}×</b></div>
      <div class="kv tot"><span>Precio por pieza</span><b>${mxn(r.precioPieza)}</b></div>
      <div class="kv"><span>Costo real por pieza</span><b style="color:var(--bad-t)">${mxn(r.costo.costo)}</b></div>
      <div class="kv"><span>Piso de costo</span><b style="color:var(--bad-t)">${mxn(r.piso)}</b></div>
      <div class="kv"><span>Margen</span><b style="color:${r.margen >= 25 ? 'var(--ok-t)' : 'var(--warn-t)'}">${r.margen}%</b></div>
      <div class="bar"><i class="${r.margen < 15 ? 'bd' : r.margen < 30 ? 'wr' : ''}" style="width:${Math.max(4, Math.min(100, r.margen * 1.7))}%"></i></div>
    </div>`;
  const dat = $('#cotDatos');
  if (dat) dat.innerHTML = `
    <div class="card">
      <label>Datos para la cotización</label>
      <div class="grid2">
        <input class="inp" placeholder="Cliente" value="${esc(DRAFT.cliente)}" data-live="cliente" aria-label="Cliente">
        <input class="inp" placeholder="Teléfono / FB" value="${esc(DRAFT.tel)}" data-live="tel" aria-label="Teléfono">
      </div>
      <div style="margin-top:9px"><input class="inp" placeholder="Notas (opcional)" value="${esc(DRAFT.notas || '')}" data-live="notas" aria-label="Notas"></div>
      <div class="btns" style="margin-top:12px">
        <button class="btn primary" onclick="guardarCotizacion()">${ico('save')} Guardar cotización</button>
        <div class="btns two">
          <button class="btn ghost" onclick="copiarMensaje()">${ico('clipboard')} Copiar mensaje</button>
          <button class="btn ghost" onclick="imprimirCot()">${ico('printer')} Imprimir</button>
        </div>
      </div>
      <div class="help"><span class="i">${ico('bulb')}</span><span>Cotizar <b>no</b> es vender. Guarda y da seguimiento; el pedido se abre solo cuando el cliente acepta.</span></div>
    </div>`;
  /* la tarjeta de precio editable se queda en su slot: el input nunca se reemplaza */
  const slot = $('#cotPrecioSlot');
  if (slot && !slot.childElementCount) slot.appendChild(pintarPrecioCard(r));
  else pintarPrecioCard(r);
  /* pulso sutil: avisa que el número cambió sin mover el foco */
  const resumen = $('#cotResumen .card.hi');
  if (resumen) { resumen.classList.remove('pulse'); void resumen.offsetWidth; resumen.classList.add('pulse'); }
  pintarMini();
  persistSoon();
  if (restaurarFoco) {
    const el = $('[data-live="precioManual"]');
    if (el) el.focus();
  }
}
onLive('precioManual', v => { DRAFT.precioManual = normNum(v); renderCotResultado(); persistSoon(); });
function setPrecioManual(v) {
  DRAFT.precioManual = Math.round(v);
  const el = $('[data-live="precioManual"]'); if (el) el.value = fmtVal(DRAFT.precioManual, 0);
  renderCotResultado();
}
/* datos generales de la cotización (cliente, teléfono, notas) */
onLive('cliente', v => { DRAFT.cliente = v; persistSoon(); });
onLive('tel', v => { DRAFT.tel = v; persistSoon(); });
onLive('notas', v => { DRAFT.notas = v; persistSoon(); });
function guardarCotizacion() {
  const r = calcCot(DRAFT);
  const id = 'ECM-' + (1062 + COTS.length);
  const cot = {
    id, modelId: DRAFT.modelId, cant: r.cant, precioUnit: r.precioPiezaConDescuento, total: r.total, piso: r.piso,
    dims: { ...DRAFT.dims }, acabados: { ...DRAFT.acabados }, forma: DRAFT.forma,
    cliente: DRAFT.cliente || 'Cliente de Facebook', tel: DRAFT.tel || '—', notas: DRAFT.notas,
    estado: DRAFT.estado, autor: SESION, fecha: hoyKey(), vigencia: addDias(10), canal: 'Facebook'
  };
  COTS.unshift(cot);
  persist();
  if (SYNC === 'online') { setSync('pending', 'Guardando…'); setTimeout(() => setSync('online', 'Cotización ' + id + ' sincronizada'), 1000); }
  else setSync(SYNC, 'Guardada en el teléfono · pendiente de subir');
  toast('Cotización ' + id + ' guardada · estado ' + cot.estado);
  go('cotizaciones');
}
function mensajeCot(cot) {
  const m = modelById(cot.modelId);
  const accs = Object.keys(cot.acabados || {}).filter(k => cot.acabados[k]);
  const nombres = { pintado: 'pintado', grabado: 'grabado', vinil: 'vinil', doble: 'doble capa', color: 'color', capas: 'capas extra' };
  return `¡Hola${cot.cliente ? ' ' + cot.cliente : ''}! Soy de *${MARCA.nombre}*, ${(MARCA.equipo || 'corte láser en madera').toLowerCase()}.

*Cotización ${cot.id}*
${ico('box') === '' ? '' : ''}${m.nombre} · ${m.dims.map(d => `${d.l} ${cot.dims[d.k]} cm`).join(' × ')}
${accs.length ? 'Acabados: ' + accs.map(a => nombres[a] || a).join(', ') : 'Sin acabados extra'}
Cantidad: ${cot.cant} pza${cot.cant > 1 ? 's' : ''}

Precio por pieza: *${mxn(cot.precioUnit)}*
Total: *${mxn(cot.total)}*
Adelanto (${CFG.anticipoPct}%): ${mxn(cot.total * CFG.anticipoPct / 100)}
Tiempo de entrega: 5 días hábiles
Vigencia: 10 días

Cualquier cambio de medida te lo recalculo al momento. ¡Gracias!`;
}
async function copiarMensaje(cotId) {
  const cot = cotId ? COTS.find(c => c.id === cotId) : { id: 'ECM-NUEVA', modelId: DRAFT.modelId, cant: DRAFT.cant, dims: DRAFT.dims, acabados: DRAFT.acabados, cliente: DRAFT.cliente, precioUnit: calcCot(DRAFT).precioPiezaConDescuento, total: calcCot(DRAFT).total };
  const txt = mensajeCot(cot);
  try { await navigator.clipboard.writeText(txt); toast('Mensaje copiado · pégalo en Facebook o WhatsApp'); }
  catch (e) {
    openSheet(`<h2 style="margin-top:0">Mensaje para el cliente</h2>
      <textarea class="inp" style="min-height:230px;font-size:13px;font-weight:500;line-height:1.5" readonly>${esc(txt)}</textarea>
      <div class="btns"><button class="btn primary" onclick="closeSheet()">Listo</button></div>`);
  }
}
function imprimirCot(cotId) {
  const cot = cotId ? COTS.find(c => c.id === cotId) : {
    id: 'ECM-NUEVA', modelId: DRAFT.modelId, cant: DRAFT.cant, dims: DRAFT.dims, acabados: DRAFT.acabados,
    cliente: DRAFT.cliente || 'Cliente de Facebook', tel: DRAFT.tel || '—',
    precioUnit: calcCot(DRAFT).precioPiezaConDescuento, total: calcCot(DRAFT).total,
    vigencia: addDias(10), fecha: hoyKey()
  };
  const m = modelById(cot.modelId);
  const acs = Object.keys(cot.acabados || {}).filter(k => cot.acabados[k]);
  const nombres = { pintado: 'Pintado', grabado: 'Grabado', vinil: 'Vinil de color', doble: 'Doble capa', color: 'Color', capas: 'Capas extra' };
  const anticipo = cot.total * CFG.anticipoPct / 100;
  $('#printSheet').innerHTML = `<div class="doc">
    <div class="hd">
      <div class="dhd">
        ${MARCA.logo ? `<img class="dlogo" src="${MARCA.logo}" alt="${esc(MARCA.nombre)}">` : `<span class="dlogo-svg">${LOGO_SVG_DEFECTO}</span>`}
        <div>
          <h3 data-marca-nombre>${esc(MARCA.nombre)}</h3>
          <div class="muted" data-marca-equipo>${esc(MARCA.equipo || '')}</div>
          <div class="muted" data-marca-tel>${esc(MARCA.telefono || '')}${MARCA.correo ? ' · ' + esc(MARCA.correo) : ''}</div>
        </div>
      </div>
      <div style="text-align:right">
        <div style="font-size:15px;font-weight:800">COTIZACIÓN</div>
        <div class="muted folio">${cot.id}</div>
        <div class="muted">${fLarga(cot.fecha || hoyKey())}</div>
        <div class="muted">Vigencia: ${fLarga(cot.vigencia || addDias(10))}</div>
      </div>
    </div>
    <div class="row2"><span>Cliente: <b>${esc(cot.cliente)}</b></span><span>Contacto: <b>${esc(cot.tel || '—')}</b></span></div>
    <div class="blk"><b>Descripción del trabajo</b></div>
    <table>
      <tr><td>Producto / modelo</td><td>${esc(m.nombre)}</td></tr>
      <tr><td>Medidas</td><td>${m.dims.map(d => d.l + ' ' + (cot.dims[d.k] ?? '—') + ' cm').join(' × ')}</td></tr>
      <tr><td>Acabados</td><td>${acs.length ? acs.map(a => nombres[a] || a).join(', ') : 'Sin acabados extra'}</td></tr>
      <tr><td>Cantidad</td><td>${cot.cant} pza${cot.cant > 1 ? 's' : ''}</td></tr>
      <tr><td>Precio por pieza</td><td>${mxn(cot.precioUnit)}</td></tr>
    </table>
    <div class="tot">
      <div class="row2" style="align-items:center">
        <span class="muted" style="letter-spacing:1px;text-transform:uppercase;font-weight:800">Total</span>
        <span class="big">${mxn(cot.total)}</span>
      </div>
      <div class="row2" style="margin-top:6px"><span>Anticipo ${CFG.anticipoPct}% para iniciar</span><b>${mxn(anticipo)}</b></div>
      <div class="row2"><span>Saldo contra entrega</span><b>${mxn(cot.total - anticipo)}</b></div>
    </div>
    <div class="cond">
      • Tiempo de entrega: 5 días hábiles a partir del anticipo y diseño aprobado.<br>
      • Cotización válida por 10 días naturales. Precios en MXN, no incluye IVA.<br>
      • El precio por pieza no cambia; el total depende solo de la cantidad.<br>
      ${MARCA.notas ? '• ' + esc(MARCA.notas) + '<br>' : ''}• Gracias por confiar en trabajo hecho a mano y con láser.
    </div>
  </div>`;
  setTimeout(() => window.print(), 60);
}

function renderCotizar() {
  renderCotCatalogo();
  renderCotMedidas();
  renderCotAcabados();
  const c = $('#cotCant'); if (c && document.activeElement !== c) c.value = DRAFT.cant;
  renderCotResultado();
}

/* =========================================================
   13 · COTIZACIONES
   ========================================================= */
let COTFILTRO = 'Todas';
const ESTADOS_COT = ['En espera', 'Pendiente', 'Seguimiento', 'Solo registro', 'Aceptada', 'Perdida'];
function renderCotizaciones() {
  const fs = ['Todas', ...ESTADOS_COT];
  $('#cotFiltros').innerHTML = fs.map(e => {
    const n = e === 'Todas' ? COTS.length : COTS.filter(c => c.estado === e).length;
    return `<button class="${e === COTFILTRO ? 'on' : ''}" onclick="COTFILTRO='${e}';renderCotizaciones()">${e} · ${n}</button>`;
  }).join('');
  const list = COTS.filter(c => COTFILTRO === 'Todas' || c.estado === COTFILTRO);
  if (!list.length) {
    $('#cotLista').innerHTML = `<div class="card"><div class="empty"><div class="ic">${ico('doc')}</div>
      <b>Sin cotizaciones en “${COTFILTRO}”</b><p>Cotizar no es vender: guarda la cotización y da seguimiento. El pedido se abre cuando el cliente acepta.</p>
      <div class="btns" style="margin-top:14px"><button class="btn primary" onclick="go('cotizar')">${ico('plus')} Cotizar ahora</button></div></div></div>`;
    return;
  }
  $('#cotLista').innerHTML = `<div class="card">${list.map(c => {
    const m = modelById(c.modelId);
    const tag = c.estado === 'Aceptada' ? 'ok' : c.estado === 'Perdida' ? 'bd' : c.estado === 'Seguimiento' ? 'vi' : c.estado === 'Pendiente' ? 'wr' : 'cy';
    const accs = Object.keys(c.acabados || {}).filter(k => c.acabados[k]).length;
    return `<div class="item">
      <div class="sp" style="min-width:0">
        <div class="t">${esc(m.nombre)} <span class="tag ${tag}" style="vertical-align:2px">${c.estado}</span></div>
        <div class="s">${esc(c.cliente)} · ${m.dims.map(d => c.dims[d.k]).join('×')} cm · ${c.cant} pza${c.cant > 1 ? 's' : ''}${accs ? ' · ' + accs + ' acabado' + (accs > 1 ? 's' : '') : ''}</div>
        <div class="meta" style="margin-top:5px">${quien(c.autor)} <span>· ${relativo(c.fecha)}</span> <span class="folio">${c.id}</span></div>
        ${c.estado === 'Perdida' && c.motivo ? `<div class="hint" style="color:var(--bad-t)">Motivo: ${esc(c.motivo)}</div>` : ''}
        ${c.pedId ? `<div class="meta" style="margin-top:4px">${idTag('→ ' + c.pedId, true)}</div>` : ''}
        <div class="row wrap" style="margin-top:8px;gap:6px">
          <button class="btn xs ghost" onclick="verCot('${c.id}')">Ver</button>
          ${!['Aceptada', 'Perdida'].includes(c.estado) ? `
            <button class="btn xs primary" onclick="aceptarCot('${c.id}')">${ico('check')} Aceptó el trabajo</button>
            <button class="btn xs ghost" onclick="perderCot('${c.id}')">Perdida</button>` : ''}
          ${c.estado === 'Aceptada' && c.pedId ? `<button class="btn xs ghost" onclick="verPedido('${c.pedId}')">Ver pedido →</button>` : ''}
          <button class="btn xs ghost" onclick="copiarMensaje('${c.id}')">${ico('clipboard')}</button>
        </div>
      </div>
      <div style="text-align:right">
        <div class="money cy">${mxn(c.total)}</div>
        <div class="hint" style="margin:3px 0 0;font-size:10.5px">${mxn(c.precioUnit)} / pza</div>
      </div>
    </div>`;
  }).join('')}</div>`;
}
function verCot(id) {
  const c = COTS.find(x => x.id === id);
  const m = modelById(c.modelId);
  const ac = Object.keys(c.acabados || {}).filter(k => c.acabados[k]);
  openSheet(`<div class="row" style="justify-content:space-between"><h2 style="margin:0">${c.id}</h2>
      <span class="tag cy">${c.estado}</span></div>
    <div class="price sm" style="margin:10px 0 4px"><span class="cur">$</span><span class="amt">${Math.round(c.total).toLocaleString('es-MX')}</span></div>
    <div class="meta">${esc(m.nombre)} · ${m.dims.map(d => d.l + ' ' + c.dims[d.k] + ' cm').join(' · ')}</div>
    <div class="card tight" style="margin-top:12px">
      <div class="kv"><span>Cliente</span><b>${esc(c.cliente)}</b></div>
      <div class="kv"><span>Cantidad</span><b>${c.cant} pza${c.cant > 1 ? 's' : ''}</b></div>
      <div class="kv"><span>Precio por pieza</span><b>${mxn(c.precioUnit)}</b></div>
      <div class="kv"><span>Acabados</span><b>${ac.length ? ac.join(', ') : 'Ninguno'}</b></div>
      <div class="kv"><span>Piso de costo</span><b style="color:var(--bad-t)">${mxn(c.piso)}</b></div>
      <div class="kv"><span>Vigencia</span><b>${fCorta(c.vigencia)}</b></div>
      <div class="kv"><span>Cotizó</span><b>${esc(trab(c.autor).id)} ${esc(trab(c.autor).nombre)}</b></div>
    </div>
    ${c.notas ? `<div class="notice cy">${ico('bulb')}<span>${esc(c.notas)}</span></div>` : ''}
    <div class="btns" style="margin-top:12px">
      ${!['Aceptada', 'Perdida'].includes(c.estado) ? `<button class="btn primary" onclick="aceptarCot('${c.id}')">${ico('check')} Aceptó el trabajo → abrir seguimiento</button>` : ''}
      <button class="btn ghost" onclick="copiarMensaje('${c.id}')">${ico('clipboard')} Copiar mensaje</button>
      <button class="btn ghost" onclick="imprimirCot('${c.id}')">${ico('printer')} Imprimir</button>
      <button class="btn ghost" onclick="closeSheet()">Cerrar</button>
    </div>`);
}
function aceptarCot(id) {
  const c = COTS.find(x => x.id === id);
  cotizarASeguimiento(id);
}
function perderCot(id) {
  const c = COTS.find(x => x.id === id);
  openSheet(`<h2 style="margin-top:0">¿Por qué se perdió?</h2>
    <p class="hint">${esc(c.cliente)} · ${mxn(c.total)}. Sirve para ajustar precios.</p>
    <div class="btns">
      <button class="btn ghost" onclick="cerrarPerder('${id}','Muy caro')">Estaba muy caro</button>
      <button class="btn ghost" onclick="cerrarPerder('${id}','Sin respuesta')">No contestó</button>
      <button class="btn ghost" onclick="cerrarPerder('${id}','Ya no lo necesita')">Ya no lo necesita</button>
      <button class="btn sm ghost" style="width:100%" onclick="closeSheet()">Cancelar</button>
    </div>`);
}
function cerrarPerder(id, motivo) {
  const c = COTS.find(x => x.id === id);
  c.estado = 'Perdida'; c.motivo = motivo;
  persist();
  closeSheet(); render(); toast('Registrada como perdida: ' + motivo);
}

/* =========================================================
   14 · PRODUCTOS Y PRECIOS
   ========================================================= */
let PRODTAB = 'cat';
function setProdTab(t) {
  PRODTAB = t;
  $('#pTabCat').classList.toggle('on', t === 'cat');
  $('#pTabNew').classList.toggle('on', t === 'new');
  $('#pTabHist').classList.toggle('on', t === 'hist');
  renderProductos();
}
function renderProductos() {
  if (PRODTAB === 'cat') return renderProdCatalogo();
  if (PRODTAB === 'new') return renderProdNuevo();
  if (PRODTAB === 'vender') return renderProdVender();
  return renderProdHist();
}
/** registrar la venta desde producto: crea la cotización aceptada y abre el seguimiento */
function venderDesdeProducto(id) {
  const d = draftNuevo(id);
  const r = calcCot(d);
  const cot = {
    id: 'ECM-' + (1062 + COTS.length), modelId: id, cant: 1, precioUnit: r.precioPiezaConDescuesto || r.precioPiezaConDescuento,
    total: r.total, piso: r.piso, dims: { ...d.dims }, acabados: {}, cliente: '', tel: '',
    estado: 'Aceptada', autor: SESION, fecha: hoyKey(), vigencia: addDias(10), canal: 'Mostrador'
  };
  COTS.unshift(cot);
  persist();
  toast('Venta directa · llena el seguimiento');
  cotizarASeguimiento(cot.id);
}
function renderProdVender() {
  $('#prodBody').innerHTML = `<div class="card">
    <h2><span>${ico('cash')}</span> Vender un producto</h2>
    <p class="hint" style="margin:0 0 10px">Registrar la venta desde el producto abre el formulario de seguimiento. Para cotizar sin vender, usa la pestaña Cotizar.</p>
    <div class="chipcat">${MODELS.map(m => `<button class="catbtn" onclick="venderDesdeProducto('${m.id}')">
      <span class="ce">${ico(iconoCat(m.cat))}</span>
      <span class="cn">${esc(m.nombre)}</span>
      <span class="cp">${mxn(r10(m.precio))}<small>/pza</small></span>
    </button>`).join('')}</div>
  </div>`;
}
function renderProdCatalogo() {
  $('#prodBody').innerHTML = `<div class="two-col">
    <div class="col"><div class="card">
      <h2><span>${ico('cube')}</span> Catálogo de modelos <span class="n">${MODELS.length}</span></h2>
      <p class="hint" style="margin:0 0 10px">Cada modelo guarda su lógica de medidas: no se crea un producto por cada tamaño.</p>
      ${MODELS.map(m => `<div class="pcard" style="cursor:default">
        <div class="em">${ico(iconoCat(m.cat))}</div>
        <div class="sp" style="min-width:0">
          <div class="nm">${esc(m.nombre)}</div>
          <div class="ds">${esc(m.cat)} · ${m.tipo === 'vol' ? 'por volumen' : 'por lado mayor'} · base ${m.tipo === 'vol' ? m.dims.map(d => d.d).join('×') + ' cm' : m.base + ' cm'}</div>
          <div class="meta" style="margin-top:3px"><span>${m.dims.map(d => d.l).join(' · ')}</span></div>
        </div>
        <div class="pr">${mxn(m.precio)}<small>por pieza base</small></div>
      </div>`).join('')}
      <div class="btns two" style="margin-top:6px">
        <button class="btn ghost" onclick="setProdTab('new')">${ico('plus')} Registrar producto</button>
        <button class="btn primary" onclick="setProdTab('vender')">${ico('cash')} Vender</button>
      </div>
    </div></div>
    <div class="col"><div class="card hi sticky-side">
      <h2><span>${ico('brain')}</span> Cómo se cobra un tamaño</h2>
      <div class="mono" style="line-height:1.8;background:rgba(0,0,0,.28);border:1px solid var(--stroke);border-radius:12px;padding:12px;color:var(--help-t)">
        cajas: (volumen ÷ volumen base)<sup>0.68</sup><br>
        planos: (lado mayor ÷ base)<sup>${CFG.exp}</sup><br>
        × precio base × acabados<br>
        = precio por pieza (no depende de la cantidad)
      </div>
      <div class="sec-t">Ejemplo: ${esc(MODELS[6].nombre)}</div>
      <table class="tbl"><thead><tr><th>Medida</th><th>Factor</th><th>Por pieza</th></tr></thead><tbody>
        ${[30, 50, 55, 70, 100].map(cm => {
    const p = precioPieza('letrero', { alto: cm * .6, ancho: cm }, {});
    return `<tr><td>${cm} cm</td><td>${p.factor.toFixed(2)}×</td><td>${mxn(p.unit)}</td></tr>`;
  }).join('')}
      </tbody></table>
      <div class="help"><span class="i">${ico('bulb')}</span><span>50 cm = $250 · 55 cm ≈ $290 · 70 cm = $400. Un solo modelo, todos los tamaños.</span></div>
    </div></div>
  </div>`;
}
function renderProdNuevo() {
  const b = window.__NEWP || (window.__NEWP = {
    nombre: '', cat: 'Caja', tipo: 'vol', precio: 400, base: 50, baseVol: 3000,
    dims: [{ k: 'largo', l: 'Largo', d: 20 }, { k: 'ancho', l: 'Ancho', d: 15 }, { k: 'alto', l: 'Alto', d: 10 }],
    acabados: { pintado: 0.30, grabado: 0.18, vinil: 0.22, doble: 0.55, color: 0.15 },
    nota: ''
  });
  const acs = [['pintado', 'Pintado', 30], ['grabado', 'Grabado', 18], ['vinil', 'Vinil', 22], ['doble', 'Doble capa', 55], ['color', 'Color', 15], ['capas', 'Capas extra', 15]];
  $('#prodBody').innerHTML = `<div class="two-col"><div class="col">
    <div class="card">
      <h2><span>${ico('plus')}</span> Registrar producto</h2>
      <p class="hint" style="margin:0 0 10px">El modelo alimenta el catálogo y los ajustes de precio. Las medidas se piden al cotizar, no aquí.</p>
      <div class="fld"><label>Nombre del modelo</label>
        <input class="inp" placeholder="Ej. Caja para botella, Charola, Letrero" value="${esc(b.nombre)}" data-live="newnombre"></div>
      <div class="fld"><label>Categoría (define el formulario de seguimiento)</label>
        <div class="chips">${['Caja', 'Charola', 'Desayunador', 'Letrero', 'Llavero', 'Adorno'].map(c => `<button class="chip ${b.cat === c ? 'on' : ''}" onclick="__NEWP.cat='${c}';renderProductos()">${c}</button>`).join('')}</div>
      </div>
      <div class="fld"><label>¿Cómo se cobra el tamaño?</label>
        <div class="seg sm">
          <button class="${b.tipo === 'vol' ? 'on' : ''}" onclick="__NEWP.tipo='vol';renderProductos()">Por volumen (cajas)</button>
          <button class="${b.tipo === 'lado' ? 'on' : ''}" onclick="__NEWP.tipo='lado';renderProductos()">Por lado mayor (planos)</button>
        </div>
      </div>
      <div class="fld"><label>Medidas base (cm)</label>
        <div class="grid3">${b.dims.map((d, i) => `<div><span class="flbl">${d.l}</span>
          <input class="inp" type="number" inputmode="decimal" min="1" data-dec="0" data-min="1" value="${d.d}"
            data-live="newdim:${i}" style="padding:11px" aria-label="${d.l}"></div>`).join('')}</div>
      </div>
      ${b.tipo === 'lado' ? `<div class="fld"><label>Lado mayor base (cm)</label>
        <input class="inp" type="number" inputmode="decimal" min="1" data-dec="0" data-min="1" value="${b.base}" data-live="newbase" style="padding:11px"></div>` : ''}
      <div class="fld"><label>Precio por pieza en la medida base</label>
        <input class="inp" type="number" inputmode="decimal" min="0" data-dec="0" data-min="0" value="${b.precio}" data-live="newprecio" style="font-size:20px;font-weight:850" aria-label="Precio por pieza base"></div>
      <div class="fld"><label>Acabados que aplican (modificadores)</label>
        <div class="chips">${acs.map(([k, n, v]) => `<button class="chip ${b.acabados[k] ? 'on' : ''}" onclick="__NEWP.acabados['${k}']=__NEWP.acabados['${k}']?0:${v / 100};renderProductos()">${n} ${b.acabados[k] ? '+' + v + '%' : ''}</button>`).join('')}</div>
      </div>
    </div>
  </div>
  <div class="col"><div class="card hi sticky-side">
    <h2><span>${ico('eye')}</span> Vista previa</h2>
    <div id="newPreview">${previewProducto()}</div>
    <div class="btns" style="margin-top:12px">
      <button class="btn primary" onclick="guardarModelo()">${ico('save')} Guardar en el catálogo</button>
      <button class="btn ghost" onclick="setProdTab('cat')">Ver catálogo</button>
    </div>
    <div class="help"><span class="i">${ico('bulb')}</span><span>Guardar aquí no cambia cotizaciones anteriores: quedan con las tarifas de cuando se hicieron.</span></div>
  </div></div></div>`;
}
function previewProducto() {
  const b = window.__NEWP || { nombre: '', precio: 0, dims: [{ d: 0 }], acabados: {}, tipo: 'vol' };
  return `<div class="meta">${esc(b.nombre || 'Modelo sin nombre')}</div>
    <div class="price sm" style="margin-top:6px"><span class="cur">$</span><span class="amt">${Math.round(normNum(b.precio)).toLocaleString('es-MX')}</span></div>
    <div class="hint">Precio por pieza en la medida base ${b.dims.map(d => d.d).join('×')} cm</div>
    <div class="divider"></div>
    <div class="kv"><span>Con pintado</span><b>${mxn(normNum(b.precio) * (1 + ((b.acabados || {}).pintado || 0)))}</b></div>
    <div class="kv"><span>Con grabado</span><b>${mxn(normNum(b.precio) * (1 + ((b.acabados || {}).grabado || 0)))}</b></div>
    <div class="kv"><span>El doble de tamaño</span><b>${mxn(normNum(b.precio) * Math.pow(2, b.tipo === 'vol' ? 3 * 0.68 : CFG.exp))}</b></div>`;
}
onLive('newnombre', v => { __NEWP.nombre = v; pintarPreviewProducto(); });
onLive('newprecio', v => { __NEWP.precio = normNum(v); pintarPreviewProducto(); });
onLive('newbase', v => { __NEWP.base = normNum(v); pintarPreviewProducto(); });
onLive('newdim', (v, el, i) => { __NEWP.dims[+i].d = normNum(v); pintarPreviewProducto(); });
function pintarPreviewProducto() { const el = $('#newPreview'); if (el) el.innerHTML = previewProducto(); }

function guardarModelo() {
  const b = window.__NEWP;
  if (!b.nombre.trim()) return toast('Ponle nombre al modelo');
  if (!b.precio) return toast('Define el precio base');
  const id = b.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || newId('m');
  const m = {
    id, nombre: b.nombre, cat: b.cat, tipo: b.tipo, precio: b.precio, base: b.base,
    baseVol: (b.dims[0].d * b.dims[1].d * (b.dims[2]?.d || 1)), dims: b.dims.map(d => ({ ...d })),
    acabados: { ...b.acabados }, nota: ''
  };
  MODELS.push(m);
  persist();
  HIST.unshift({ id: 'H-' + (32 + HIST.length), fecha: hoyKey(), tipo: 'producto', nombre: m.nombre + ' · nuevo modelo', antes: '—', despues: mxn(m.precio), autor: SESION, contar: true });
  window.__NEWP = null;
  toast('Modelo agregado al catálogo');
  setProdTab('cat');
}
function renderProdHist() {
  $('#prodBody').innerHTML = `<div class="card">
    <h2><span>${ico('clock')}</span> Historial de precios</h2>
    <p class="hint" style="margin:0 0 6px">Cada cambio queda con quién y cuándo. Si un registro no debe contar para tus promedios, apágalo.</p>
    ${HIST.map(x => `<div class="item">
      <div class="sp"><div class="t" style="opacity:${x.contar ? 1 : .55}">${esc(x.nombre)} ${x.contar ? '' : '<span class="tag wr" style="vertical-align:2px">no cuenta</span>'}</div>
      <div class="s">${x.antes} → <b style="color:var(--accent-t)">${x.despues}</b> · ${x.tipo}</div>
      <div class="meta" style="margin-top:4px">${idTag(x.autor)} <span>${esc(trab(x.autor).nombre)} · ${relativo(x.fecha)}</span></div>
      <div class="row" style="gap:6px;margin-top:7px">
        <button class="btn xs ${x.contar ? 'ghost' : 'primary'}" onclick="toggleContar('${x.id}')">${x.contar ? 'No contar este precio' : 'Contar de nuevo'}</button>
      </div></div></div>`).join('')}
  </div>`;
}
function toggleContar(id) {
  const x = HIST.find(h => h.id === id); x.contar = !x.contar;
  persist();
  render(); toast(x.contar ? 'Se cuenta en el historial' : 'Excluido del historial');
}

/* =========================================================
   15 · PEDIDOS Y SEGUIMIENTO
   ========================================================= */
let PEDFILTRO = 'Activos';
function verPedido(id) { openSheet(''); renderPedSheet(id); }
function renderPedSheet(id) {
  const p = PEDS.find(x => x.id === id); if (!p) return;
  const m = modelById(p.modelId);
  const falta = p.total - p.cobrado;
  const dias = diasEntre(hoyKey(), p.fechaEntrega);
  const esHoy = !p.entregado && dias === 0;
  openSheet(`
    <div class="row" style="justify-content:space-between">
      <div><h2 style="margin:0">${p.id}</h2><div class="meta">${esc(p.cliente)} · ${esc(p.tel || '')}</div></div>
      <span class="tag ${p.entregado ? (falta > 0 ? 'bd' : 'ok') : esHoy ? 'bd' : 'cy'}">${p.entregado ? (falta > 0 ? 'Adeudo' : 'Liquidado') : etapaTxt(p.etapa)}</span>
    </div>

    ${!p.entregado && p.cobrado <= 0 ? `<div class="notice red">${ico('alert')}<span><b>Sin adelanto registrado.</b> El trabajo no puede avanzar hasta que registres el adelanto.</span></div>` : ''}
    ${esHoy ? `<div class="notice red">${ico('alert')}<span><b>La entrega es HOY.</b> Si no alcanzas, reagenda para apagar la alerta.</span></div>` : ''}
    ${p.entregado && falta > 0 ? `<div class="notice red">${ico('receipt')}<span><b>Adeudo de ${mxn(falta)}.</b> Ficha roja hasta que se cobre.</span></div>` : ''}

    <div class="card tight" style="margin-top:10px">
      <div class="kv"><span>Producto</span><b>${esc(m.nombre)}</b></div>
      <div class="kv"><span>Especificación</span><b>${esc(p.variante || '—')}</b></div>
      <div class="kv"><span>Medidas</span><b>${m.dims.map(d => d.l + ' ' + (p.dims[d.k] ?? '—')).join(' × ')} cm</b></div>
      ${p.material ? `<div class="kv"><span>Material</span><b>${esc(p.material)}</b></div>` : ''}
      ${p.acabado ? `<div class="kv"><span>Acabado</span><b>${esc(p.acabado)}${p.color ? ' · ' + esc(p.color) : ''}</b></div>` : ''}
      ${p.grabado ? `<div class="kv"><span>Grabado</span><b>${esc(p.grabadoTexto || 'Sí')}</b></div>` : ''}
      ${p.forma && p.forma !== 'Recta' ? `<div class="kv"><span>Forma</span><b>${esc(p.forma)}</b></div>` : ''}
      ${p.led ? `<div class="kv"><span>Luz LED</span><b>Sí</b></div>` : ''}
      <div class="kv"><span>Cantidad</span><b>${p.cant} pza${p.cant > 1 ? 's' : ''}</b></div>
      <div class="kv"><span>Inicio</span><b>${diaCorto(p.fechaInicio)}</b></div>
      <div class="kv"><span>Entrega</span><b style="color:${esHoy ? 'var(--bad-t)' : '#fff'}">${diaCorto(p.fechaEntrega)} · ${relativo(p.fechaEntrega)}</b></div>
      ${p.fechaEntregaReal ? `<div class="kv"><span>Entregado</span><b>${diaCorto(p.fechaEntregaReal)}</b></div>` : ''}
      <div class="kv"><span>Asignado a</span><b>${esc(trab(p.trabajador).id)} · ${esc(trab(p.trabajador).nombre)}</b></div>
      <div class="kv"><span>Asignó</span><b>${esc(trab(p.asignadoPor).id)} · ${esc(trab(p.asignadoPor).nombre)}</b></div>
    </div>

    <div class="card tight" style="margin-top:10px">
      <div class="kv"><span>Total</span><b>${mxn(p.total)}</b></div>
      <div class="kv"><span>Cobrado</span><b style="color:var(--ok-t)">${mxn(p.cobrado)}</b></div>
      <div class="kv tot"><span>Saldo</span><b style="color:${falta > 0 ? 'var(--bad-t)' : 'var(--ok-t)'}">${mxn(falta)}</b></div>
      ${p.entregado ? `<div class="kv"><span>Estado del cobro</span><b style="color:${falta > 0 ? 'var(--bad-t)' : 'var(--ok-t)'}">${falta > 0 ? 'Adeudo' : 'Buena (liquidado)'}</b></div>` : ''}
    </div>

    <div class="stages">
      ${ETAPAS.map((e, i) => `<div class="st ${p.entregado || i < p.etapa ? 'done' : i === p.etapa ? 'now' : ''}"><div class="d"></div>${e}</div>`).join('')}
    </div>

    <div class="btns two" style="margin-top:12px">
      ${puedeAvanzar(p) ? `<button class="btn primary" onclick="closeSheet();avanzarPedido('${p.id}')">${ico('tool')} ${etapaTxt(p.etapa + 1)}</button>` : ''}
      ${!p.entregado && !esHoy ? `<button class="btn ghost" onclick="closeSheet();reagendar('${p.id}')">${ico('calendar')} Reagendar</button>` : ''}
      ${p.cobrado <= 0 ? `<button class="btn ghost" onclick="closeSheet();registrarAdelanto('${p.id}')">${ico('cash')} Adelanto</button>` : ''}
      ${!p.entregado ? `<button class="btn primary" onclick="closeSheet();marcarEntregado('${p.id}')">${ico('check')} Entregado</button>` : ''}
      ${esHoy ? `<button class="btn danger" onclick="closeSheet();reagendar('${p.id}')">${ico('calendar')} Reagendar</button>` : ''}
      ${p.entregado && falta > 0 ? `<button class="btn ghost" onclick="closeSheet();cobrarPedido('${p.id}')">${ico('cash')} Cobrar saldo</button>` : ''}
    </div>
    <div class="btns" style="margin-top:8px"><button class="btn ghost" onclick="closeSheet()">Cerrar</button></div>
  `);
}
function cobrarPedido(id) {
  const p = PEDS.find(x => x.id === id);
  const falta = p.total - p.cobrado;
  openSheet(`<h2 style="margin-top:0">Registrar cobro</h2>
    <p class="hint">${p.id} · ${esc(p.cliente)} · saldo ${mxn(falta)}</p>
    <div class="fld" style="margin-top:10px"><label>Cantidad cobrada</label>
      <input class="inp" id="cobMonto" type="number" value="${falta}" style="font-size:22px;font-weight:850"></div>
    <div class="chips"><button class="chip" onclick="$('#cobMonto').value=${falta}">Cobrar todo (${mxn(falta)})</button></div>
    <div class="fld" style="margin-top:10px"><label>Método</label>
      <select class="inp" id="cobMet"><option>Efectivo</option><option>Transferencia</option><option>Tarjeta</option></select></div>
    <div class="btns two" style="margin-top:10px">
      <button class="btn ghost" onclick="closeSheet()">Cancelar</button>
      <button class="btn primary" onclick="confirmarCobro('${p.id}')">Guardar cobro</button>
    </div>`);
}
function confirmarCobro(id) {
  const p = PEDS.find(x => x.id === id);
  const monto = Math.max(0, +($('#cobMonto').value || 0));
  if (!monto) return toast('Escribe el monto');
  p.cobrado += monto;
  p.liquidado = p.cobrado >= p.total;
  COBROS.unshift({ id: 'C-' + (411 + COBROS.length), fecha: hoyKey(), cliente: p.cliente, pedId: p.id, tipoProducto: modelById(p.modelId).nombre, concepto: 'Cobro de saldo', monto, metodo: $('#cobMet').value, autor: SESION });
  logPed(p, 'Cobro de ' + mxn(monto) + (p.liquidado ? ' · queda liquidado' : ''));
  persist();
  closeSheet(); render(); toast(p.liquidado ? 'Pedido liquidado' : 'Cobro registrado');
}
function renderPedidos() {
  const fs = ['Activos', 'Todos', 'En cola', 'Cortando', 'Pintando', 'Listo', 'Entregado', 'Adeudo', 'Hoy'];
  const hoy = hoyKey();
  const list = PEDS.filter(p => {
    if (PEDFILTRO === 'Activos') return !p.entregado;
    if (PEDFILTRO === 'Todos') return true;
    if (PEDFILTRO === 'Entregado') return p.entregado;
    if (PEDFILTRO === 'Adeudo') return p.entregado && p.cobrado < p.total;
    if (PEDFILTRO === 'Hoy') return !p.entregado && p.fechaEntrega === hoy;
    return !p.entregado && etapaTxt(p.etapa) === PEDFILTRO;
  });
  $('#pedFiltros').innerHTML = fs.map(f => {
    let n = 0;
    if (f === 'Activos') n = PEDS.filter(p => !p.entregado).length;
    else if (f === 'Todos') n = PEDS.length;
    else if (f === 'Entregado') n = PEDS.filter(p => p.entregado).length;
    else if (f === 'Adeudo') n = PEDS.filter(p => p.entregado && p.cobrado < p.total).length;
    else if (f === 'Hoy') n = PEDS.filter(p => !p.entregado && p.fechaEntrega === hoy).length;
    else n = PEDS.filter(p => !p.entregado && etapaTxt(p.etapa) === f).length;
    return `<button class="${f === PEDFILTRO ? 'on' : ''}" onclick="PEDFILTRO='${f}';renderPedidos()">${f} · ${n}</button>`;
  }).join('');

  if (!list.length) {
    $('#pedLista').innerHTML = `<div class="card"><div class="empty"><div class="ic">${ico('box')}</div>
      <b>Sin pedidos en “${PEDFILTRO}”</b><p>Los pedidos se abren cuando marcas “Aceptó el trabajo” en una cotización o registras la venta.</p>
      <div class="btns" style="margin-top:14px"><button class="btn primary" onclick="go('cotizaciones')">Ver cotizaciones</button></div></div></div>`;
    return;
  }
  $('#pedLista').innerHTML = list.map(p => {
    const m = modelById(p.modelId);
    const falta = p.total - p.cobrado;
    const dias = diasEntre(hoy, p.fechaEntrega);
    const esHoy = !p.entregado && dias === 0;
    const tare = !p.entregado && dias === 1;
    const sinAdelanto = p.cobrado <= 0 && !p.entregado;
    const adeudo = p.entregado && falta > 0;
    const borde = adeudo || esHoy ? 'bad' : tare || sinAdelanto ? 'warnc' : '';
    return `<div class="card ${borde}" style="margin-bottom:10px">
      <div class="row" style="justify-content:space-between;align-items:flex-start">
        <div style="min-width:0">
          <div class="t" style="font-weight:800;font-size:15px">${esc(p.cliente)}</div>
          <div class="s" style="font-size:12px;color:var(--dim2)">${esc(m.nombre)} · ${m.dims.map(d => p.dims[d.k]).join('×')} cm · ${p.cant} pza${p.cant > 1 ? 's' : ''}</div>
          <div class="meta" style="margin-top:5px">${quien(p.trabajador)} <span>·</span> <span class="folio">${p.id}</span></div>
        </div>
        <span class="tag ${adeudo ? 'bd' : p.entregado ? 'ok' : esHoy ? 'bd' : tare ? 'wr' : 'cy'}">${p.entregado ? (adeudo ? 'Adeudo' : 'Buena') : etapaTxt(p.etapa)}</span>
      </div>

      ${esHoy ? `<div class="notice red">${ico('alert')}<span><b>Entrega HOY.</b> Marca entregado antes de que termine el día o reagenda.</span></div>` : ''}
      ${tare ? `<div class="notice amber">${ico('clock')}<span>Entrega <b>mañana</b> (${fCorta(p.fechaEntrega)}). Aviso de 24 h.</span></div>` : ''}
      ${sinAdelanto ? `<div class="notice amber">${ico('cash')}<span><b>Sin adelanto:</b> el trabajo no inicia hasta registrarlo.</span></div>` : ''}
      ${adeudo ? `<div class="notice red">${ico('receipt')}<span><b>Adeudo ${mxn(falta)}</b> de ${mxn(p.total)}. Ficha roja hasta cobrar.</span></div>` : ''}

      <div class="stages">${ETAPAS.map((e, i) => `<div class="st ${p.entregado || i < p.etapa ? 'done' : i === p.etapa ? 'now' : ''}"><div class="d"></div>${e}</div>`).join('')}</div>

      <div class="row" style="justify-content:space-between;margin-top:10px;gap:8px">
        <div class="hint" style="margin:0">${ico('calendar')} ${diaCorto(p.fechaInicio)} → <b style="color:${esHoy ? 'var(--bad-t)' : 'var(--txt)'}">${diaCorto(p.fechaEntrega)}</b>
          ${p.reagendado ? `<span class="tag wr" style="margin-left:6px">reagendado ${p.reagendado}×</span>` : ''}</div>
        <div class="money ${falta > 0 ? 'bd' : 'cy'}">${mxn(p.total)}</div>
      </div>
      <div class="row" style="justify-content:space-between;margin-top:2px">
        <span class="hint" style="margin:0">Anticipo/cobrado ${mxn(p.cobrado)}</span>
        <span class="hint" style="margin:0;color:${falta > 0 ? 'var(--warn-t)' : 'var(--ok-t)'}">Saldo ${mxn(falta)}</span>
      </div>

      <div class="row wrap" style="margin-top:10px;gap:6px">
        <button class="btn xs ghost" onclick="renderPedSheet('${p.id}')">Abrir ficha</button>
        ${puedeAvanzar(p) ? `<button class="btn xs ${sinAdelanto ? 'ghost' : 'primary'}" onclick="avanzarPedido('${p.id}')">→ ${etapaTxt(p.etapa + 1)}</button>` : ''}
        ${!p.entregado ? `<button class="btn xs ghost" onclick="marcarEntregado('${p.id}')">${ico('check')} Entregado</button>` : ''}
        ${esHoy ? `<button class="btn xs danger" onclick="reagendar('${p.id}')">${ico('calendar')} Reagendar</button>` : ''}
        ${adeudo ? `<button class="btn xs ghost" onclick="cobrarPedido('${p.id}')">${ico('cash')} Cobrar</button>` : ''}
      </div>
    </div>`;
  }).join('');
}

/* =========================================================
   16 · DINERO (cobros y ganancias)
   ========================================================= */
let DINTAB = 'mes';
function setDinTab(t) {
  DINTAB = t;
  ['mes', 'graf', 'cob', 'perd'].forEach(k => { const b = $('#dTab' + k[0].toUpperCase() + k.slice(1)); if (b) b.classList.toggle('on', k === t); });
  renderDinero();
}
function setDinero(t) { setDinTab(t); }
function cobradoMes(off = 0) {
  const d = new Date(); d.setMonth(d.getMonth() - off);
  const pre = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  return COBROS.filter(c => c.fecha.startsWith(pre)).reduce((a, c) => a + c.monto, 0);
}
function totalAnio() {
  const y = new Date().getFullYear();
  const deCobros = COBROS.filter(c => c.fecha.startsWith(String(y))).reduce((a, c) => a + c.monto, 0);
  const previos = HIST_VENTAS.reduce((a, x) => a + x.monto, 0);
  return { total: deCobros + previos, deCobros, previos };
}
function productoMasGanancia() {
  const map = {};
  COBROS.forEach(c => { map[c.tipoProducto] = (map[c.tipoProducto] || 0) + c.monto; });
  const arr = Object.entries(map).sort((a, b) => b[1] - a[1]);
  return arr.length ? { nombre: arr[0][0], monto: arr[0][1], arr } : { nombre: '—', monto: 0, arr: [] };
}
function vendidosMes() {
  const d = new Date(); const pre = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const peds = PEDS.filter(p => p.entregado && (p.fechaEntregaReal || '').startsWith(pre));
  const extras = COBROS.filter(c => !c.pedId && c.fecha.startsWith(pre));
  const piezas = peds.reduce((a, p) => a + p.cant, 0);
  const monto = peds.reduce((a, p) => a + p.total, 0) + extras.reduce((a, c) => a + c.monto, 0);
  return { peds, extras, piezas, monto };
}
function renderDinero() {
  if (DINTAB === 'mes') renderDineroMes();
  else if (DINTAB === 'graf') renderDineroGraf();
  else if (DINTAB === 'cob') renderDineroCobros();
  else renderPerdidas();
}
function renderDineroMes() {
  const mes = cobradoMes(0), mesPasado = cobradoMes(1);
  const anio = totalAnio();
  const top = productoMasGanancia();
  const vm = vendidosMes();
  const adeudos = PEDS.filter(p => p.entregado && p.cobrado < p.total);
  const totalAdeudo = adeudos.reduce((a, p) => a + (p.total - p.cobrado), 0);
  const dif = mes - mesPasado;
  $('#dineroBody').innerHTML = `<div class="two-col">
    <div class="col">
      <div class="tiles">
        <div class="tile wide" style="border-color:rgba(46,233,214,.35);background:linear-gradient(165deg,rgba(46,233,214,.10),rgba(255,255,255,.045))">
          <div class="k">Cobrado en ${MESES_L[new Date().getMonth()]}</div>
          <div class="v" style="color:var(--accent-t);font-size:26px">${mxn(mes)}</div>
          <div class="d">${dif >= 0 ? '▲' : '▼'} ${mxn(Math.abs(dif))} contra el mes pasado (${mxn(mesPasado)})</div>
        </div>
        <div class="tile"><div class="k">Total del año ${new Date().getFullYear()}</div><div class="v">${mxn(anio.total)}</div><div class="d">${mxn(anio.deCobros)} cobrado aquí</div></div>
        <div class="tile"><div class="k">Producto más rentable</div><div class="v" style="font-size:15px;letter-spacing:-.3px">${esc(top.nombre)}</div><div class="d">${mxn(top.monto)} cobrados</div></div>
        <div class="tile"><div class="k">Piezas vendidas del mes</div><div class="v">${vm.piezas}</div><div class="d">${vm.peds.length} pedido(s) entregado(s)</div></div>
        <div class="tile"><div class="k">Por cobrar (adeudos)</div><div class="v" style="color:var(--bad-t)">${mxn(totalAdeudo)}</div><div class="d">${adeudos.length} pedido(s) con saldo</div></div>
      </div>
      <div class="card" style="margin-top:12px">
        <h2><span>${ico('cash')}</span> Captura rápida de cobro</h2>
        <div class="grid2">
          <div><span style="font-size:10.5px;color:var(--dim2);font-weight:750">Monto</span>
            <input class="inp" id="dMonto" type="number" inputmode="decimal" placeholder="$0" style="font-size:20px;font-weight:850"></div>
          <div><span style="font-size:10.5px;color:var(--dim2);font-weight:750">Cliente</span>
            <input class="inp" id="dCliente" placeholder="Nombre"></div>
        </div>
        <div class="grid2" style="margin-top:8px">
          <div><span style="font-size:10.5px;color:var(--dim2);font-weight:750">Producto</span>
            <select class="inp" id="dProd">${MODELS.map(m => `<option>${esc(m.cat)}</option>`).join('')}</select></div>
          <div><span style="font-size:10.5px;color:var(--dim2);font-weight:750">Método</span>
            <select class="inp" id="dMet"><option>Efectivo</option><option>Transferencia</option><option>Tarjeta</option></select></div>
        </div>
        <button class="btn primary" style="margin-top:10px" onclick="capturarCobro()">${ico('plus')} Registrar cobro</button>
        <div class="help"><span class="i">${ico('bulb')}</span><span>Aquí solo entra dinero cobrado. Los adelantos y las liquidaciones de pedidos se registran desde la ficha del pedido.</span></div>
      </div>
    </div>
    <div class="col">
      <div class="card hi sticky-side">
        <h2><span>${ico('chart')}</span> Ventas del mes por producto</h2>
        ${top.arr.length ? `<div class="bars">${top.arr.slice(0, 5).map(([n, v], i) => {
    const max = top.arr[0][1] || 1;
    return `<div class="b"><span class="n">${esc(n)}</span><span class="v">${mxn(v)}</span>
            <span class="t"><i class="${i === 0 ? '' : 'vi'}" style="width:${Math.max(6, v / max * 100)}%"></i></span></div>`;
  }).join('')}</div>` : `<div class="empty"><div class="ic">${ico('cash')}</div><b>Sin cobros este mes</b><p>Registra el primer cobro en la captura rápida.</p></div>`}
        <div class="btns" style="margin-top:12px"><button class="btn ghost" onclick="setDinTab('graf')">${ico('chart')} Ver todas las gráficas</button></div>
      </div>
    </div>
  </div>`;
}
function renderDineroGraf() {
  /* ranking cotizados vs vendidos */
  const cotPorTipo = {}, pedPorTipo = {};
  COTS.forEach(c => { const k = modelById(c.modelId).cat; cotPorTipo[k] = (cotPorTipo[k] || 0) + c.cant; });
  PEDS.forEach(p => { if (p.entregado) { const k = modelById(p.modelId).cat; pedPorTipo[k] = (pedPorTipo[k] || 0) + p.cant; } });
  const tipos = [...new Set([...Object.keys(cotPorTipo), ...Object.keys(pedPorTipo)])];
  const maxR = Math.max(1, ...tipos.map(t => Math.max(cotPorTipo[t] || 0, pedPorTipo[t] || 0)));
  const ranking = tipos.sort((a, b) => (pedPorTipo[b] || 0) - (pedPorTipo[a] || 0));

  /* piezas vendidas por producto */
  const piezas = PEDS.filter(p => p.entregado).map(p => ({ n: modelById(p.modelId).nombre, c: p.cant, m: p.total }))
    .reduce((acc, x) => { const f = acc.find(a => a.n === x.n); if (f) { f.c += x.c; f.m += x.m; } else acc.push({ ...x }); return acc; }, [])
    .sort((a, b) => b.c - a.c);

  /* temporadas: ventas por mes (histórico + actual) */
  const anio = totalAnio();
  const mesActual = new Date().getMonth();
  const serie = MESES.map((_, i) => i <= mesActual ? (i === mesActual ? cobradoMes(0) : (HIST_VENTAS.find(h => h.mes === i + 1)?.monto || 0)) : null);
  const validos = serie.filter(v => v !== null);
  const maxMes = Math.max(1, ...validos);
  const prom = validos.reduce((a, b) => a + b, 0) / (validos.length || 1);

  /* cumplimiento de entrega: al término del día de la fecha = cumplido */
  const entregados = PEDS.filter(p => p.entregado);
  const cumplidos = entregados.filter(p => diasEntre(p.fechaEntregaReal, p.fechaEntrega) >= 0);
  const tardes = entregados.length - cumplidos.length;
  const pct = entregados.length ? Math.round(cumplidos.length / entregados.length * 100) : 100;
  const bloques = 10, llenos = Math.round(pct / 100 * bloques);

  $('#dineroBody').innerHTML = `<div class="two-col">
    <div class="col">
      <div class="card">
        <h2><span>${ico('target')}</span> Más cotizados vs más vendidos</h2>
        <p class="hint" style="margin:0 0 10px">Lo que pides (cyan) contra lo que de verdad se entrega (violeta), por piezas.</p>
        <div class="bars">${ranking.map(t => `<div class="b">
          <span class="n">${esc(t)}</span><span class="v">${pedPorTipo[t] || 0} vendidas · ${cotPorTipo[t] || 0} cotizadas</span>
          <span class="t" style="height:14px">
            <i style="width:${Math.max(4, (cotPorTipo[t] || 0) / maxR * 100)}%"></i>
            <i class="vi" style="width:${Math.max(4, (pedPorTipo[t] || 0) / maxR * 100)}%"></i>
          </span></div>`).join('')}</div>
        <div class="legend" style="margin-top:10px;grid-template-columns:1fr 1fr;display:grid">
          <div><i style="background:#2ee9d6"></i> Cotizadas</div><div><i style="background:#8b5cf6"></i> Vendidas</div>
        </div>
      </div>

      <div class="card">
        <h2><span>${ico('layers')}</span> Piezas vendidas</h2>
        ${piezas.length ? `<div class="bars">${piezas.map(p => `<div class="b"><span class="n">${esc(p.n)}</span>
          <span class="v">${p.c} pza · ${mxn(p.m)}</span>
          <span class="t"><i class="ok" style="width:${Math.max(6, p.c / Math.max(...piezas.map(x => x.c)) * 100)}%"></i></span></div>`).join('')}</div>` : `<div class="hint">Aún no hay entregas registradas.</div>`}
      </div>

      <div class="card">
        <h2><span>${ico('chart')}</span> Temporadas altas y bajas</h2>
        <p class="hint" style="margin:0 0 4px">Cobrado por mes. Los picos son tus temporadas altas.</p>
        <div class="cols">${serie.map((v, i) => {
    const alto = v !== null && v >= prom * 1.15;
    const bajo = v !== null && v < prom * 0.85;
    return `<div class="c ${i === mesActual ? 'now' : alto ? 'hi' : bajo ? 'lo' : ''}">
            <div class="bar2" style="height:${v === null ? 4 : Math.max(6, v / maxMes * 100)}%"></div>
            <div class="num">${v === null ? '—' : Math.round(v / 1000) + 'k'}</div>
            <div class="m">${MESES[i]}</div></div>`;
  }).join('')}</div>
        <div class="legend" style="margin-top:8px;display:grid;grid-template-columns:1fr 1fr">
          <div><i style="background:#3ff0dc"></i> Temporada normal</div>
          <div><i style="background:#fbbf24"></i> Temporada alta (${MESES[serie.indexOf(Math.max(...serie.filter(v => v !== null)))]})</div>
          <div><i style="background:rgba(46,233,214,.25);border:1px dashed #2ee9d6"></i> Mes en curso</div>
        </div>
      </div>
    </div>

    <div class="col">
      <div class="card hi">
        <h2><span>${ico('clock')}</span> Cumplimiento de entrega</h2>
        <p class="hint" style="margin:0 0 6px">Se aprueba si se entrega <b>antes de que termine el día</b> de la fecha prometida. No se mide en horas.</p>
        <div class="row" style="align-items:flex-end;gap:10px">
          <div style="font-size:40px;font-weight:850;letter-spacing:-2px;color:${pct >= 90 ? 'var(--ok-t)' : pct >= 70 ? 'var(--warn-t)' : 'var(--bad-t)'}">${pct}%</div>
          <div class="hint" style="margin:0 0 6px">${cumplidos.length} de ${entregados.length} pedidos a tiempo</div>
        </div>
        <div class="seg-bar">${Array.from({ length: bloques }).map((_, i) => `<i class="${i < llenos ? (pct >= 90 ? 'g' : pct >= 70 ? 'y' : 'r') : ''}"></i>`).join('')}</div>
        <div class="divider"></div>
        ${entregados.map(p => {
    const ok = diasEntre(p.fechaEntregaReal, p.fechaEntrega) >= 0;
    return `<div class="item" style="padding:8px 0">
            <div class="sp"><div class="t" style="font-size:13px">${esc(p.cliente)} <span class="hint" style="margin:0">· ${esc(modelById(p.modelId).nombre)}</span></div>
            <div class="s">Prometido ${fCorta(p.fechaEntrega)} · entregado ${fCorta(p.fechaEntregaReal)}</div></div>
            <span class="tag ${ok ? 'ok' : 'bd'}">${ok ? 'A tiempo' : 'Con retraso'}</span>
          </div>`;
  }).join('')}
      </div>

      <div class="card">
        <h2><span>${ico('receipt')}</span> Productos vendidos del mes</h2>
        ${vendidosMes().peds.length || vendidosMes().extras.length ? `
          ${vendidosMes().peds.map(p => `<div class="item" style="padding:8px 0">
            <div class="sp"><div class="t" style="font-size:13.5px">${esc(modelById(p.modelId).nombre)} · ${p.cant} pza</div>
            <div class="s">${esc(p.cliente)} · ${fCorta(p.fechaEntregaReal)} · ${esc(trab(p.trabajador).id)}</div></div>
            <div class="money cy">${mxn(p.total)}</div></div>`).join('')}
          ${vendidosMes().extras.map(c => `<div class="item" style="padding:8px 0">
            <div class="sp"><div class="t" style="font-size:13.5px">${esc(c.tipoProducto)} · venta directa</div>
            <div class="s">${esc(c.cliente)} · ${fCorta(c.fecha)} · ${esc(trab(c.autor).id)}</div></div>
            <div class="money cy">${mxn(c.monto)}</div></div>`).join('')}
        ` : `<div class="hint">Este mes apenas empieza: aún no hay entregas registradas.</div>`}
        <div class="kv tot"><span>Total del mes</span><b>${mxn(vendidosMes().monto)}</b></div>
      </div>
    </div>
  </div>`;
}
function renderDineroCobros() {
  $('#dineroBody').innerHTML = `<div class="card">
    <h2><span>${ico('cash')}</span> Cobros registrados <span class="n">${COBROS.length}</span></h2>
    <p class="hint" style="margin:0 0 6px">Adelantos, liquidaciones y ventas de mostrador. Cada registro dice quién lo hizo.</p>
    ${COBROS.map(c => `<div class="item">
      <div class="sp"><div class="t">${esc(c.cliente)}</div>
      <div class="s">${esc(c.concepto)} · ${esc(c.tipoProducto)}${c.pedId ? ' · ' + c.pedId : ''}</div>
      <div class="meta" style="margin-top:4px">${idTag(c.autor)} <span>${esc(trab(c.autor).nombre)} · ${fCorta(c.fecha)}</span></div></div>
      <div class="money cy">+${mxn(c.monto)}</div>
    </div>`).join('')}
  </div>`;
}
function capturarCobro() {
  const monto = +($('#dMonto').value || 0);
  if (!monto) return toast('Escribe el monto del cobro');
  COBROS.unshift({
    id: 'C-' + (411 + COBROS.length), fecha: hoyKey(), cliente: $('#dCliente').value.trim() || 'Cliente',
    pedId: '', tipoProducto: $('#dProd').value, concepto: 'Cobro directo', monto, metodo: $('#dMet').value, autor: SESION
  });
  persist();
  toast('Cobro de ' + mxn(monto) + ' registrado');
  if (SYNC === 'online') { setSync('pending'); setTimeout(() => setSync('online'), 900); }
  renderDinero();
}
function renderPerdidas() {
  const total = PERDIDAS.reduce((a, p) => a + p.monto, 0);
  $('#dineroBody').innerHTML = `<div class="two-col"><div class="col">
    <div class="card">
      <h2><span>${ico('warning')}</span> Pérdidas <span class="n">${mxn(total)}</span></h2>
      <p class="hint" style="margin:0 0 10px">Registrar pérdidas es opcional: sirve para saber cuánto se pierde por material dañado o trabajos rehechos.</p>
      ${PERDIDAS.map(p => `<div class="item">
        <div class="sp"><div class="t">${esc(p.motivo)}</div>
        <div class="s">${esc(p.desc)}${p.pedId ? ' · ' + p.pedId : ''}</div>
        <div class="meta" style="margin-top:4px">${idTag(p.autor)} <span>${esc(trab(p.autor).nombre)} · ${relativo(p.fecha)}</span></div></div>
        <div class="money bd">−${mxn(p.monto)}</div>
      </div>`).join('') || `<div class="hint">Sin pérdidas registradas.</div>`}
    </div>
  </div><div class="col">
    <div class="card hi">
      <h2><span>${ico('plus')}</span> Registrar pérdida</h2>
      <div class="fld"><label>Motivo</label>
        <select class="inp" id="pMotivo"><option>Material dañado</option><option>Trabajo rehecho</option><option>Cliente no pagó</option><option>Otro</option></select></div>
      <div class="fld"><label>Descripción</label><input class="inp" id="pDesc" placeholder="Qué pasó"></div>
      <div class="fld"><label>Monto estimado</label><input class="inp" id="pMonto" type="number" inputmode="decimal" placeholder="$0"></div>
      <button class="btn ghost" onclick="guardarPerdida()">${ico('save')} Guardar pérdida</button>
      <div class="help"><span class="i">${ico('bulb')}</span><span>No es obligatorio registrar cada pérdida; solo cuando quieras medirla.</span></div>
    </div>
  </div></div>`;
}
function guardarPerdida() {
  const monto = +($('#pMonto').value || 0);
  if (!monto) return toast('Escribe el monto');
  PERDIDAS.unshift({ id: 'P-' + (23 + PERDIDAS.length), fecha: hoyKey(), motivo: $('#pMotivo').value, desc: $('#pDesc').value || '—', monto, autor: SESION, pedId: '' });
  persist();
  toast('Pérdida registrada'); render();
}

/* =========================================================
   17 · AJUSTES (costos, fórmula, formularios, trabajadores)
   ========================================================= */
let AJTAB = 'general';
function setAjustes(t) {
  AJTAB = t;
  ['taller', 'tema', 'general', 'equipo', 'costos', 'nube', 'datos'].forEach(k => { const b = $('#aTab' + k[0].toUpperCase() + k.slice(1)); if (b) b.classList.toggle('on', k === t); });
  renderAjustes();
  renderDevPanel();
}
/** Modo desarrollador: desbloquea fórmula, formularios y reglas finas */
function toggleDev(force) {
  DEV_MODE = typeof force === 'boolean' ? force : !DEV_MODE;
  document.body.classList.toggle('dev', DEV_MODE);
  persist();
  renderDevPanel();
  toast(DEV_MODE ? 'Modo avanzado activado · ves las herramientas finas' : 'Modo simple activado · interfaz limpia');
}
function renderDevPanel() {
  const box = $('#devPanel'); if (!box) return;
  box.innerHTML = `<div class="card quiet" style="margin-top:12px">
    <div class="row" style="justify-content:space-between;gap:10px">
      <div style="min-width:0">
        <div style="font-weight:800;font-size:13.5px">Modo avanzado</div>
        <div class="mini">Fórmula, exponente de curva, modificadores y configuración de campos. Oculto para el uso diario.</div>
      </div>
      <button id="devSw" class="sw ${DEV_MODE ? 'on' : ''}" style="width:auto;padding:0;border:0;background:transparent" onclick="toggleDev()" aria-label="Modo avanzado">
        <div class="tg"></div>
      </button>
    </div>
    ${DEV_MODE ? `<div class="chips" style="margin-top:12px">
        <button class="chip on" onclick="setAjustesAvanzado('formula')">Fórmula</button>
        <button class="chip" onclick="setAjustesAvanzado('forms')">Formularios</button>
        <button class="chip" onclick="setAjustesAvanzado('mods')">Modificadores</button>
      </div>
      <div id="avanzadoBody" style="margin-top:10px"></div>` : ''}
  </div>`;
  if (DEV_MODE) renderAjustesAvanzado();
}
let AVTAB = null;
function setAjustesAvanzado(t) {
  AVTAB = t; window.__AVTAB = t;
  $$('#devPanel .chip').forEach(c => c.classList.remove('on'));
  const idx = { formula: 0, forms: 1, mods: 2 }[t];
  const chips = $$('#devPanel .chip'); if (chips[idx]) chips[idx].classList.add('on');
  renderAjustesAvanzado();
}
function renderAjustesAvanzado() {
  const box = $('#avanzadoBody'); if (!box) return;
  if (AVTAB === 'forms') { renderAjustesForms(true); return; }
  if (AVTAB === 'mods') { renderAjustesMods(); return; }
  AVTAB = 'formula'; window.__AVTAB = 'formula';
  box.innerHTML = `<div class="card quiet" style="margin:0">
    <h2 style="font-size:13px"><span>${ico('sliders')}</span> Fórmula</h2>
    ${ajusteNum('exp', 'Exponente de la curva (planos)', 'x', 'Más alto = los tamaños grandes suben más rápido.')}
    ${ajusteNum('laserMin', 'Costo por minuto de láser', '$')}
    ${ajusteNum('tarifaHora', 'Tarifa por hora', '$')}
    ${ajusteNum('minimo', 'Cobro mínimo por pieza', '$')}
    <div id="ajustePreview" style="margin-top:8px">${previewAjustes(false)}</div>
    <div class="mono" style="margin-top:10px;line-height:1.7;background:rgba(0,0,0,.3);border:1px solid var(--stroke);border-radius:12px;padding:10px;color:var(--help-t);font-size:11.5px">
      cajas: (vol ÷ vol base)<sup>0.68</sup> · planos: (lado mayor ÷ base)<sup>${CFG.exp}</sup><br>
      precio = base × factor × acabados · piso = costo con merma ${CFG.merma}%
    </div>
  </div>`;
}
function renderAjustesMods() {
  const box = $('#avanzadoBody'); if (!box) return;
  box.innerHTML = `<div class="card quiet" style="margin:0">
    <h2 style="font-size:13px"><span>${ico('puzzle')}</span> Modificadores por modelo</h2>
    ${MODELS.map(m => `<div style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.07)">
      <div style="font-size:12.5px;font-weight:750">${esc(m.nombre)}</div>
      <div class="chips" style="margin-top:5px">${Object.keys(m.acabados).map(k => `<button class="chip ${m.acabados[k] ? 'on' : ''}"
        onclick="MODELS.find(x=>x.id==='${m.id}').acabados['${k}']=${m.acabados[k] ? 0 : 0.2};renderAjustesAvanzado();persistSoon()">${k} ${m.acabados[k] ? '+' + Math.round(m.acabados[k] * 100) + '%' : ''}</button>`).join('')}</div>
    </div>`).join('')}
    <div class="help"><span class="i">${ico('bulb')}</span><span>Tocar un modificador lo activa o desactiva con +20%. Los cambios aplican a cotizaciones nuevas.</span></div>
  </div>`;
}
function ajusteNum(k, nombre, suf, hint) {
  return `<div style="padding:9px 0;border-bottom:1px solid rgba(255,255,255,.07)">
    <div class="row" style="justify-content:space-between;gap:10px">
      <div style="min-width:0"><div style="font-size:13.5px;font-weight:750">${nombre}</div>
        ${hint ? `<div style="font-size:11px;color:var(--dim2);line-height:1.3">${hint}</div>` : ''}</div>
      <div class="row" style="gap:4px;flex:0 0 auto">
        <input class="inp" type="number" inputmode="decimal" step="any" value="${CFG[k]}" data-dec="2" data-min="0"
          data-live="cfg:${k}" style="width:92px;padding:10px;font-size:15px;text-align:right" aria-label="${nombre}">
        <span style="font-size:13px;color:var(--cyan);font-weight:800;min-width:12px">${suf}</span>
      </div>
    </div></div>`;
}
onLive('cfg', (v, el, k) => {
  CFG[k] = k === 'redondeo' ? Math.max(1, Math.round(normNum(v))) : normNum(v);
  pintarPreviewAjustes();
  persistSoon();
});
function pintarPreviewAjustes() {
  const el = $('#ajustePreview'); if (el) el.innerHTML = previewAjustes();
  const ef = $('#editPreview'); if (ef) ef.innerHTML = previewAjustes();
}
function previewAjustes(conCosto = true) {
  const ej = ['letrero', 'caja-tapa', 'llaveo2', 'llavero'].filter(id => modelById(id).id === id).slice(0, 3).map(id => {
    const m = modelById(id);
    const d = Object.fromEntries(m.dims.map(x => [x.k, x.d]));
    const c = costoPieza(m, d, {}); const p = precioPieza(m, d, {});
    return { m, piso: c.piso, costo: c.costo, precio: p.unit };
  });
  return ej.map(e => `<div class="item" style="padding:9px 0">
    <div class="sp"><div class="t" style="font-size:13.5px">${esc(e.m.nombre)}</div>
      <div class="s">${conCosto ? 'costo ' + mxn(e.costo) + ' · piso ' + mxn(e.piso) : 'piso ' + mxn(e.piso) + ' · margen ' + Math.round((e.precio - e.costo) / (e.precio || 1) * 100) + '%'}</div></div>
    <div class="money cy">${mxn(e.precio)}</div></div>`).join('');
}
function renderAjustes() {
  if (AJTAB === 'taller') return renderTaller();
  if (AJTAB === 'tema') return renderTema();
  if (AJTAB === 'nube') return renderNube();
  if (AJTAB === 'general') return renderAjustesGeneral();
  if (AJTAB === 'equipo') return renderTrabajadores();
  if (AJTAB === 'costos') return renderAjustesCostos();
  return renderAjustesDatos();
}
/* =========================================================
   Ajustes → Taller · nombre, logo y datos del presupuesto
   ========================================================= */
function renderTaller() {
  const box = $('#ajustesBody'); if (!box) return;
  box.innerHTML = `<div class="two-col"><div class="col">
    <div class="card">
      <h2><span>${ico('store')}</span> Nombre y logo</h2>
      <div class="row" style="gap:12px;align-items:flex-start">
        <div class="logo-prev" id="logoPrev">${MARCA.logo ? `<img src="${MARCA.logo}" alt="Logo actual" style="max-width:100%;max-height:100%;object-fit:contain">` : LOGO_SVG_DEFECTO}</div>
        <div style="flex:1;min-width:0">
          <label for="mNombre">Nombre del taller o de la app</label>
          <input class="inp" id="mNombre" value="${esc(MARCA.nombre)}" data-live="marca:nombre" maxlength="42" placeholder="Ej. El Cubo de Madera" aria-label="Nombre del taller">
          <label style="margin-top:10px" for="mEquipo">Subtítulo corto</label>
          <input class="inp" id="mEquipo" value="${esc(MARCA.equipo)}" data-live="marca:equipo" maxlength="42" placeholder="Ej. Corte láser · SLP" aria-label="Subtítulo">
        </div>
      </div>
      <div class="btns two" style="margin-top:12px">
        <label class="btn ghost" style="cursor:pointer;margin:0">
          ${ico('upload')} Subir imagen
          <input type="file" id="logoFile" accept="image/*" style="display:none" onchange="cargarLogo(this)">
        </label>
        <label class="btn ghost" style="cursor:pointer;margin:0">
          ${ico('camera')} Tomar foto
          <input type="file" id="logoCam" accept="image/*" capture="environment" style="display:none" onchange="cargarLogo(this)">
        </label>
      </div>
      <div class="btns two" style="margin-top:8px">
        <button class="btn ghost" onclick="quitarLogo()">${ico('undo')} Usar ícono por defecto</button>
        <button class="btn ghost" onclick="toast('El logo se guarda solo en este teléfono y en la nube')">${ico('shield')} ¿Dónde se guarda?</button>
      </div>
      <div class="help"><span class="i">${ico('bulb')}</span><span>PNG, JPG o SVG. Se recorta a 320 px para que no pese. Aparece en el <b>encabezado</b>, en la <b>tarjeta de cotización</b> y en el <b>documento del cliente</b>.</span></div>
    </div>
    <div class="card">
      <h2><span>${ico('clipboard')}</span> Datos del documento</h2>
      <div class="grid2">
        <div><label for="mTel">Teléfono / WhatsApp</label>
          <input class="inp" id="mTel" value="${esc(MARCA.telefono)}" data-live="marca:telefono" placeholder="444 123 4567" aria-label="Teléfono"></div>
        <div><label for="mCorreo">Correo o red social</label>
          <input class="inp" id="mCorreo" value="${esc(MARCA.correo)}" data-live="marca:correo" placeholder="@cubo.madera" aria-label="Correo"></div>
      </div>
      <label style="margin-top:10px" for="mNotas">Notas al pie del presupuesto</label>
      <textarea class="inp" id="mNotas" data-live="marca:notas" placeholder="Anticipo, garantías, tiempos…" aria-label="Notas">${esc(MARCA.notas)}</textarea>
      <div class="help"><span class="i">${ico('bulb')}</span><span>El documento del cliente <b>nunca</b> muestra costos, margen ni fórmula.</span></div>
    </div>
  </div><div class="col">
    <div class="card hi" id="tallerPreview"></div>
  </div></div>`;
  pintarTaller();
}
/** vista previa en vivo de la tarjeta de cotización */
function pintarTaller() {
  const box = $('#tallerPreview'); if (!box) return;
  const m = modelById(DRAFT.modelId) || MODELS[0];
  const r = calcCot(DRAFT);
  const aviso = box.dataset.firma !== String(r.total);
  box.dataset.firma = String(r.total);
  box.innerHTML = `
    <div class="row" style="gap:10px;align-items:center">
      <div class="logo-prev" data-marca-logo>${MARCA.logo ? `<img src="${MARCA.logo}" alt="" style="max-width:100%;max-height:100%;object-fit:contain">` : LOGO_SVG_DEFECTO}</div>
      <div style="min-width:0">
        <div style="font-size:15px;font-weight:850;line-height:1.15" data-marca-nombre>${esc(MARCA.nombre)}</div>
        <div class="mini" data-marca-equipo>${esc(MARCA.equipo)}</div>
      </div>
    </div>
    <div class="divider"></div>
    <div class="lbl" style="margin:0">Así se ve tu cotización</div>
    <div class="row" style="justify-content:space-between;margin-top:6px">
      <div style="font-size:13px;font-weight:750">${esc(m.nombre)}</div>
      <div class="tag cy">${r.cant} pza${r.cant > 1 ? 's' : ''}</div>
    </div>
    <div class="meta">${m.dims.map(d => `${d.l} ${DRAFT.dims[d.k]} cm`).join(' · ')}</div>
    <div class="price sm" style="margin-top:8px"><span class="cur">$</span><span class="amt">${Math.round(r.total).toLocaleString('es-MX')}</span></div>
    <div class="mini" style="margin-top:2px">Total · anticipo ${CFG.anticipoPct}% = ${mxn(r.total * CFG.anticipoPct / 100)}</div>
    <div class="divider"></div>
    <div class="mini" data-marca-tel>${esc(MARCA.telefono || 'Tu teléfono aparecerá aquí')}</div>
    <div class="mini" data-marca-notas style="margin-top:4px">${esc(MARCA.notas || '')}</div>`;
  if (aviso) box.classList.add('pulse');
}

/* =========================================================
   Ajustes → Tema · 3 temas persistentes
   ========================================================= */
function renderTema() {
  const box = $('#ajustesBody'); if (!box) return;
  const opt = (k) => {
    const t = TEMAS[k]; const on = temaActual() === k;
    const sw = k === 'cyan'
      ? `<span class="sw3" style="background:#04121a"><i style="background:#2ee9d6"></i><i style="background:#0a2830"></i></span>`
      : k === 'grafito'
        ? `<span class="sw3" style="background:#0e0f12"><i style="background:#fbbf24"></i><i style="background:#24262b"></i></span>`
        : `<span class="sw3" style="background:#f4f2ec"><i style="background:#0d9488"></i><i style="background:#ffffff"></i></span>`;
    return `<button class="theme-opt ${on ? 'on' : ''}" data-tema="${k}" onclick="setTema('${k}',true);renderAjustes()">
      ${sw}<span style="min-width:0"><b>${t.nombre}</b><small>${t.desc}</small></span>
      ${on ? `<span class="tag cy" style="margin-left:auto">Activo</span>` : ''}</button>`;
  };
  box.innerHTML = `<div class="two-col"><div class="col">
    <div class="card">
      <h2><span>${ico('palette')}</span> Tema de la app</h2>
      <div class="theme-grid">${opt('cyan')}${opt('grafito')}${opt('claro')}</div>
      <div class="help"><span class="i">${ico('bulb')}</span><span><b>Claro taller</b> está pensado para trabajar a pleno sol; <b>grafito</b> es el de mayor contraste en interiores. El tema se guarda en este dispositivo.</span></div>
    </div>
    <div class="card">
      <h2><span>${ico('eye')}</span> Ayuda visual</h2>
      <div class="sw on"><div class="tx"><b>Resaltado de lo seleccionado</b><small>Botones, chips, interruptores y pestañas activas con borde y palomita.</small></div><div class="tg"></div></div>
      <div class="sw on"><div class="tx"><b>Pulso al actualizar el precio</b><small>El bloque de resultado se ilumina un instante cuando cambia un valor.</small></div><div class="tg"></div></div>
      <div class="sw"><div class="tx"><b>Texto más grande</b><small>Aumenta 8% el tamaño base para leer sin lentes.</small></div><div class="tg" onclick="event.stopPropagation();toggleTextoGrande()"></div></div>
      <div class="row wrap" style="gap:6px;margin-top:12px">
        <span class="chip on">Seleccionado</span><span class="chip">Sin seleccionar</span>
        <span class="tag ok">Pagado</span><span class="tag wr">Pendiente</span><span class="tag bd">Adeudo</span>
      </div>
    </div>
  </div><div class="col">
    <div class="card hi">
      <h2><span>${ico('palette')}</span> Cómo se ve</h2>
      <div class="lbl" style="margin:0">Precio por pieza</div>
      <div class="price"><span class="cur">$</span><span class="amt" style="font-size:38px">380</span></div>
      <div class="divider"></div>
      <div class="btns"><button class="btn primary">${ico('check')} Botón principal</button>
        <button class="btn ghost">${ico('box')} Botón secundario</button></div>
      <div class="sw on" style="margin-top:10px"><div class="tx"><b>Interruptor activo</b><small>Así se ve encendido</small></div><div class="tg"></div></div>
    </div>
  </div></div>`;
}
function toggleTextoGrande() {
  const on = document.documentElement.classList.toggle('txt-lg');
  try { localStorage.setItem('elcubo.txtlg', on ? '1' : '0'); } catch (e) { }
  toast(on ? 'Texto más grande activado' : 'Texto normal');
}

/* =========================================================
   Ajustes → Nube · Supabase (con cola local)
   ========================================================= */
function renderNube() {
  const box = $('#ajustesBody'); if (!box) return;
  const c = (window.CuboCloud && window.CuboCloud.cfg) || { enabled: false, url: '', taller: 'el-cubo-de-madera' };
  const st = (window.CuboCloud && window.CuboCloud.state) || (navigator.onLine ? 'online' : 'offline');
  const pend = (window.CuboCloud && window.CuboCloud.pendingCount) || 0;
  const last = window.CuboCloud && window.CuboCloud.lastSync;
  const err = window.CuboCloud && window.CuboCloud.lastError;
  const badge = c.enabled
    ? `<span class="badge-s ok">Conectado</span>`
    : `<span class="badge-s mu">Solo local</span>`;
  box.innerHTML = `<div class="two-col"><div class="col">
    <div class="card">
      <h2><span>${ico('cloud')}</span> Sincronización con Supabase ${badge}</h2>
      <div class="cloudbox">
        <div class="cloudrow"><span class="mini">Estado</span>
          <b style="font-size:12.5px">${st === 'online' ? 'En línea · todo subido' : st === 'pending' ? 'Pendiente de subir' : (c.enabled ? 'Sin conexión · se guarda local' : 'Trabajando solo en este teléfono')}</b></div>
        <div class="cloudrow"><span class="mini">Cambios en cola</span><b style="font-size:12.5px">${pend}</b></div>
        <div class="cloudrow"><span class="mini">Última subida</span><b style="font-size:12.5px">${last ? hhmm(last) : '—'}</b></div>
        <div class="cloudrow"><span class="mini">Taller</span><b style="font-size:12.5px">${esc(c.taller || '—')}</b></div>
      </div>
      ${err ? `<div class="notice red" style="margin-top:10px">${ico('alert')}<span>${esc(err)}</span></div>` : ''}
      <div class="btns two" style="margin-top:12px">
        <button class="btn primary" onclick="forzarSync()">${ico('upload')} Subir ahora</button>
        <button class="btn ghost" onclick="traerNube()">${ico('download')} Traer de la nube</button>
      </div>
      <div class="btns two" style="margin-top:8px">
        <button class="btn ghost" onclick="probarNube()">${ico('link')} Probar conexión</button>
        <button class="btn ghost" onclick="syncTap()">${ico('refresh')} Cambiar estado</button>
      </div>
      <div class="help"><span class="i">${ico('shield')}</span><span>Sin señal, cada cambio se guarda primero en el teléfono y se sube solo al volver la conexión. El indicador de arriba siempre dice la verdad.</span></div>
    </div>
    <div class="card">
      <h2><span>${ico('sliders')}</span> Conexión manual</h2>
      <p class="hint">Normalmente llega sola desde <code>api/config</code> (variables de entorno en Vercel). Solo llénala si trabajas sin servidor.</p>
      <label for="cbUrl">URL del proyecto</label>
      <input class="inp" id="cbUrl" placeholder="https://xxxx.supabase.co" value="${esc(c.url || '')}" data-live="nube:url" autocomplete="off" spellcheck="false">
      <label style="margin-top:10px" for="cbKey">Llave pública (anon / publishable)</label>
      <input class="inp" id="cbKey" type="password" placeholder="sb_publishable_…" value="${esc((window.CuboCloud && window.CuboCloud.cfg.key) || '')}" data-live="nube:key" autocomplete="off" spellcheck="false">
      <label style="margin-top:10px" for="cbTaller">Identificador del taller</label>
      <input class="inp" id="cbTaller" value="${esc(c.taller || 'el-cubo-de-madera')}" data-live="nube:taller" spellcheck="false">
      <div class="btns two" style="margin-top:12px">
        <button class="btn primary" onclick="guardarNube()">${ico('save')} Guardar y conectar</button>
        <button class="btn ghost" onclick="olvidarNube()">${ico('trash')} Olvidar</button>
      </div>
      <div class="help"><span class="i">${ico('alert')}</span><span>Usa <b>solo</b> la llave pública. La llave <code>service_role</code> nunca debe estar en el navegador.</span></div>
    </div>
  </div><div class="col">
    <div class="card hi">
      <h2><span>${ico('cloud')}</span> Qué se sincroniza</h2>
      <div class="kv"><span>Cotizaciones</span><b>${COTS.length}</b></div>
      <div class="kv"><span>Pedidos</span><b>${PEDS.length}</b></div>
      <div class="kv"><span>Cobros</span><b>${COBROS.length}</b></div>
      <div class="kv"><span>Modelos y precios</span><b>${MODELS.length}</b></div>
      <div class="kv"><span>Nombre, logo y tema</span><b>${MARCA.logo ? 'Sí' : 'Texto'}</b></div>
      <div class="divider"></div>
      <div class="mini">Un solo documento por taller (<code>cubo_documents</code>, id <code>snap</code>): cada subida reemplaza el anterior y conserva la versión del esquema.</div>
    </div>
    <div class="card">
      <h2><span>${ico('shield')}</span> Despliegue en Vercel</h2>
      <div class="mini" style="line-height:1.7">
        1 · Importa el repositorio en Vercel.<br>
        2 · Variables: <code>SUPABASE_URL</code>, <code>SUPABASE_ANON_KEY</code>.<br>
        3 · Build: <code>npm run build</code> (solo verifica, no compila).<br>
        4 · Listo: la app y <code>/api/config</code> quedan en el mismo dominio.
      </div>
      <button class="btn ghost" style="margin-top:10px" onclick="copiarGuiaVercel()">${ico('clipboard')} Copiar esta guía</button>
    </div>
  </div></div>`;
}
function copiarGuiaVercel() {
  const txt = 'Despliegue El Cubo de Madera en Vercel\n1) Importar repositorio\n2) Environment Variables: SUPABASE_URL, SUPABASE_ANON_KEY (opcional SUPABASE_TALLER)\n3) Build command: npm run build\n4) Framework: Other · Output: . (raíz)';
  (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(
    () => toast('Guía copiada'),
    () => toast('Copia manual: revisa README.md → Despliegue')
  );
}
function guardarNube() {
  const url = ($('#cbUrl') || {}).value || '';
  const key = ($('#cbKey') || {}).value || '';
  const taller = ($('#cbTaller') || {}).value || 'el-cubo-de-madera';
  if (!url || !key) return toast('Escribe la URL y la llave pública');
  if (!/^https?:\/\//.test(url.trim())) return toast('La URL debe empezar con https://');
  if (!window.CuboCloud) return toast('La capa de nube no está cargada');
  const cfg = window.CuboCloud.setConfig(url.trim(), key.trim(), taller.trim());
  toast(cfg.enabled ? 'Conectado · subiendo cambios' : 'Revisa la URL y la llave');
  window.CuboCloud.flush();
  setTimeout(renderNube, 600);
}
function olvidarNube() {
  if (window.CuboCloud) window.CuboCloud.clearConfig();
  toast('Conexión olvidada · la app sigue funcionando local');
  renderNube();
}
async function probarNube() {
  if (!window.CuboCloud) return toast('Sin capa de nube');
  toast('Probando conexión…');
  const r = await window.CuboCloud.test();
  toast(r.ok ? 'Conexión correcta con Supabase' : 'No se pudo conectar: ' + (r.error || 'revisa URL y llave'));
  if (!r.ok) renderNube();
}
async function forzarSync() {
  if (!window.CuboCloud) return;
  if (!window.CuboCloud.cfg.enabled) return toast('Configura la conexión primero');
  await window.CuboCloud.flush();
  renderNube();
  toast(window.CuboCloud.lastError ? 'No se pudo subir: ' + window.CuboCloud.lastError : 'Todo subido');
}
async function traerNube() {
  if (!window.CuboCloud) return;
  if (!window.CuboCloud.cfg.enabled) return toast('Configura la conexión primero');
  const r = await window.CuboCloud.pull();
  if (!r || !r.payload) return toast('La nube todavía no tiene datos de este taller');
  aplicarSnapshot(r.payload, 'nube');
  toast('Datos traídos de la nube · ' + (r.updatedAt ? new Date(r.updatedAt).toLocaleString('es-MX') : ''));
}

function renderAjustesGeneral() {
  $('#ajustesBody').innerHTML = `<div class="two-col"><div class="col">
    <div class="card">
      <h2><span>${ico('gear')}</span> Operación diaria</h2>
      <div class="frow"><div class="k">Tu usuario</div>
        <select class="inp" onchange="SESION=this.value;persist();render()">
          ${TRABAJADORES.filter(t => t.activo).map(t => `<option value="${t.id}" ${t.id === SESION ? 'selected' : ''}>${t.id} · ${esc(t.nombre)}</option>`).join('')}
        </select></div>
      <div class="frow"><div class="k">Anticipo</div>
        <div class="row" style="gap:4px">
          <input class="inp" type="number" inputmode="decimal" data-dec="0" data-min="0" value="${CFG.anticipoPct}" data-live="cfg:anticipoPct" style="text-align:right;padding:10px">
          <span style="font-size:13px;color:var(--cyan);font-weight:800">%</span>
        </div></div>
      <div class="frow"><div class="k">Avisos al día</div>
        <div class="row" style="gap:4px">
          <input class="inp" type="number" inputmode="numeric" data-dec="0" data-min="1" value="${CFG.avisosDia}" data-live="cfg:avisosDia" style="text-align:right;padding:10px">
          <span style="font-size:13px;color:var(--cyan);font-weight:800">máx</span>
        </div></div>
      <div class="frow"><div class="k">Redondeo</div>
        <select class="inp" onchange="CFG.redondeo=+this.value;persist();render()">
          ${[1, 5, 10, 50].map(v => `<option value="${v}" ${CFG.redondeo === v ? 'selected' : ''}>a $${v}</option>`).join('')}
        </select></div>
      <div class="help"><span class="i">${ico('bulb')}</span><span>Solo lo indispensable para el día a día. Lo técnico vive en <b>Modo avanzado</b> (abajo).</span></div>
    </div>
  </div><div class="col">
    <div class="card hi">
      <h2><span>${ico('chart')}</span> Tu taller hoy</h2>
      <div class="kv"><span>Pedidos activos</span><b>${PEDS.filter(p => !p.entregado).length}</b></div>
      <div class="kv"><span>Entregas hoy</span><b>${PEDS.filter(p => !p.entregado && p.fechaEntrega === hoyKey()).length}</b></div>
      <div class="kv"><span>Cotizaciones por seguir</span><b>${COTS.filter(c => ['Seguimiento', 'En espera', 'Pendiente'].includes(c.estado)).length}</b></div>
      <div class="kv"><span>Cobrado del mes</span><b style="color:var(--accent-t)">${mxn(cobradoMes(0))}</b></div>
      <div class="kv"><span>Por cobrar</span><b style="color:var(--warn-t)">${mxn(PEDS.filter(p => p.entregado && p.cobrado < p.total).reduce((a, p) => a + (p.total - p.cobrado), 0))}</b></div>
      <div class="divider"></div>
      <div class="mini">Equipo activo: ${TRABAJADORES.filter(t => t.activo).map(t => t.id).join(' · ')}</div>
    </div>
  </div></div>`;
}
function renderAjustesDatos() {
  $('#ajustesBody').innerHTML = `<div class="two-col"><div class="col">
    <div class="card">
      <h2><span>${ico('save')}</span> Datos guardados en el teléfono</h2>
      <div class="kv"><span>Último guardado automático</span><b id="saveStamp">${ULTIMO_GUARDADO ? 'Guardado ' + hhmm(ULTIMO_GUARDADO) : 'al cambiar algo'}</b></div>
      <div class="kv"><span>Cotizaciones</span><b>${COTS.length}</b></div>
      <div class="kv"><span>Pedidos</span><b>${PEDS.length}</b></div>
      <div class="kv"><span>Cobros</span><b>${COBROS.length}</b></div>
      <div class="kv"><span>Modelos</span><b>${MODELS.length}</b></div>
      <div class="btns two" style="margin-top:12px">
        <button class="btn ghost" onclick="exportarJSON()">${ico('download')} Respaldar</button>
        <button class="btn ghost" onclick="$('#fileImport').click()">${ico('upload')} Restaurar</button>
      </div>
      <input type="file" id="fileImport" accept="application/json" style="display:none" onchange="importarJSON(this)">
      <button class="btn danger" style="margin-top:8px" onclick="if(confirm('¿Borrar los datos guardados y volver a los ejemplos?'))borrarLocal()">Borrar datos locales</button>
      <div class="help"><span class="i">${ico('shield')}</span><span>Todo se guarda en este navegador: al recargar no pierdes tus pruebas. El respaldo te sirve para pasar los datos a otro teléfono.</span></div>
    </div>
  </div><div class="col">
    <div class="card hi">
      <h2><span>${ico('bulb')}</span> Cómo funciona el guardado</h2>
      <div class="mini" style="line-height:1.6">
        · Se guarda solo, 0.25 s después de cada cambio.<br>
        · Sobrevive recargas y cierres del navegador.<br>
        · Si abres la app en modo incógnito, se pierde al cerrar.<br>
        · Los ejemplos iniciales solo se cargan la primera vez.
      </div>
      <div class="btns" style="margin-top:12px"><button class="btn ghost" onclick="exportarJSON()">${ico('download')} Descargar respaldo ahora</button></div>
    </div>
  </div></div>`;
}
function renderAjustesCostos() {
  $('#ajustesBody').innerHTML = `<div class="notice cy">${ico('bulb')}<span>Estos números son la base de todo. Los cambios aplican a <b>cotizaciones nuevas</b>; las anteriores conservan sus tarifas.</span></div>
  <div class="two-col" style="margin-top:12px"><div class="col"><div class="card">
    <h2><span>${ico('calc')}</span> Costos del taller</h2>
    ${ajusteNum('merma', 'Merma de material', '%', 'Lo que se pierde en pruebas y fallas.')}
    ${ajusteNum('margen', 'Margen objetivo', '%', 'Lo que quieres ganar arriba del costo.')}
    ${ajusteNum('minimo', 'Cobro mínimo por pieza', '$', 'Ninguna pieza se cobra abajo de esto.')}
    ${ajusteNum('anticipoPct', 'Anticipo para iniciar', '%', 'Sin este adelanto el trabajo no arranca.')}
    <div class="mini" style="margin-top:10px">Costo de láser, tarifa por hora y exponente de la curva están en <b>Modo avanzado</b> (abajo).</div>
  </div></div>
  <div class="col"><div class="card hi sticky-side">
    <h2><span>${ico('chart')}</span> Efecto en el catálogo</h2>
    <div id="ajustePreview">${previewAjustes()}</div>
    <div class="btns" style="margin-top:12px"><button class="btn ghost" onclick="setAjustes('formula')">Ver fórmula completa →</button></div>
  </div></div></div>`;
}
function renderAjustesFormula() {
  $('#ajustesBody').innerHTML = `<div class="notice amber">${ico('warning')}<span><b>Los cambios aplican a cotizaciones nuevas; las anteriores conservan sus tarifas.</b> Cada cotización guardada se puede recalcular a mano.</span></div>
  <div class="two-col" style="margin-top:12px"><div class="col">
    <div class="card"><h2><span>${ico('sliders')}</span> Parámetros de la fórmula</h2>
      ${ajusteNum('laserMin', 'Costo por minuto de láser', '$')}
      ${ajusteNum('tarifaHora', 'Tarifa por hora', '$')}
      ${ajusteNum('margen', 'Margen', '%')}
      ${ajusteNum('merma', 'Merma', '%')}
      ${ajusteNum('minimo', 'Cobro mínimo', '$')}
      ${ajusteNum('exp', 'Exponente de la curva (planos)', 'x', 'Más alto = los tamaños grandes suben más rápido.')}
    </div>
    <div class="card"><h2><span>${ico('cube')}</span> Modificadores por modelo</h2>
      <p class="hint" style="margin:0 0 8px">Se editan por modelo en Productos. Aquí ves el resumen.</p>
      ${MODELS.slice(0, 6).map(m => `<div class="item" style="padding:7px 0"><div class="sp"><div class="t" style="font-size:13px">${esc(m.nombre)}</div>
        <div class="s">${Object.keys(m.acabados).filter(k => m.acabados[k]).map(k => k + ' +' + Math.round(m.acabados[k] * 100) + '%').join(' · ') || 'sin acabados'}</div></div></div>`).join('')}
    </div>
  </div>
  <div class="col"><div class="card hi sticky-side">
    <h2><span>${ico('eye')}</span> Vista previa en vivo</h2>
    <div id="editPreview">${previewAjustes(false)}</div>
    <div class="mono" style="margin-top:10px;line-height:1.8;background:rgba(0,0,0,.28);border:1px solid var(--stroke);border-radius:12px;padding:12px;color:var(--help-t)">
      cajas: (vol ÷ vol base)<sup>0.68</sup><br>
      planos: (lado mayor ÷ base)<sup>${CFG.exp}</sup><br>
      costo = material×(1+${CFG.merma}%) + min×${mxn2(CFG.laserMin)} + h×${mxn(CFG.tarifaHora)}<br>
      precio = base × factor × acabados<br>
      piso = costo · redondeo $${CFG.redondeo}
    </div>
    <div class="btns" style="margin-top:12px">
      <button class="btn ghost" onclick="toast('Ajustes guardados para cotizaciones nuevas');setSync('pending','Ajustes pendientes de subir')">${ico('save')} Guardar ajustes</button>
    </div>
  </div></div></div>`;
}
function renderAjustesForms(enAvanzado) {
  const cats = Object.keys(FORMS);
  const destino = enAvanzado ? $('#avanzadoBody') : $('#ajustesBody');
  if (!destino) return;
  destino.innerHTML = `<div class="notice cy">${ico('bulb')}<span>Activa o desactiva campos por tipo de producto. <b>Aplica a pedidos nuevos.</b> Al elegir Caja no se pregunta luz LED ni doble capa.</span></div>
  <div style="margin-top:12px">${cats.map(cat => `<div class="card">
    <h2><span>${ico(iconoCat(cat) === 'box' ? 'box' : iconoCat(cat))}</span> ${cat} <span class="n">${Object.values(FORMS[cat]).filter(Boolean).length} campos</span></h2>
    <div class="chips">${Object.keys(FORMS[cat]).map(k => `<button class="chip ${FORMS[cat][k] ? 'on' : ''}" onclick="FORMS['${cat}']['${k}']=${FORMS[cat][k] ? 0 : 1};${'${enAvanzado}'} ? renderAjustesAvanzado() : renderAjustes();persistSoon()">${FORMS[cat][k] ? '✓' : '○'} ${CAMPOS_LBL[k] || k}</button>`).join('')}</div>
  </div>`).join('')}
  <div class="card">
    <h2><span>${ico('toolbox')}</span> Opciones editables</h2>
    <div class="fld"><label>Materiales</label><input class="inp" value="${OPCIONES_FORM.materiales.join(', ')}" oninput="OPCIONES_FORM.materiales=this.value.split(',').map(s=>s.trim()).filter(Boolean)"></div>
    <div class="fld"><label>Formas de caja</label><input class="inp" value="${OPCIONES_FORM.formas.join(', ')}" oninput="OPCIONES_FORM.formas=this.value.split(',').map(s=>s.trim()).filter(Boolean)"></div>
    <div class="fld"><label>Colores</label><input class="inp" value="${OPCIONES_FORM.colores.join(', ')}" oninput="OPCIONES_FORM.colores=this.value.split(',').map(s=>s.trim()).filter(Boolean)"></div>
    <div class="fld"><label>Acabados sencillos</label><input class="inp" value="${OPCIONES_FORM.acabados.join(', ')}" oninput="OPCIONES_FORM.acabados=this.value.split(',').map(s=>s.trim()).filter(Boolean)"></div>
    <div class="help"><span class="i">${ico('bulb')}</span><span>Separa con comas.</span></div>
  </div></div>`;
  if (enAvanzado) persistSoon();
}
function renderTrabajadores() {
  $('#ajustesBody').innerHTML = `<div class="two-col"><div class="col">
    <div class="card">
      <h2><span>${ico('users')}</span> Trabajadores <span class="n">${TRABAJADORES.length}</span></h2>
      <p class="hint" style="margin:0 0 10px">Cada pedido, cotización y cobro queda con el ID de quien lo hizo.</p>
      ${TRABAJADORES.map(t => `<div class="item">
        <div class="sp"><div class="t">${idTag(t.id)} ${esc(t.nombre)} ${t.id === SESION ? '<span class="tag cy" style="vertical-align:2px">tú</span>' : ''} ${t.activo ? '' : '<span class="tag" style="vertical-align:2px">inactivo</span>'}</div>
          <div class="s">${esc(t.rol)}</div></div>
        <div class="row" style="gap:6px">
          ${t.id !== SESION ? `<button class="btn xs ghost" onclick="SESION='${t.id}';render()">Usar</button>` : ''}
          <button class="btn xs ghost" onclick="toggleTrab('${t.id}')">${t.activo ? 'Pausar' : 'Activar'}</button>
        </div>
      </div>`).join('')}
    </div>
  </div><div class="col">
    <div class="card hi">
      <h2><span>${ico('plus')}</span> Registrar trabajador</h2>
      <div class="fld"><label>Nombre</label><input class="inp" id="tNombre" placeholder="Nombre completo"></div>
      <div class="fld"><label>Rol en el taller</label><input class="inp" id="tRol" placeholder="Corte, pintura, entregas…"></div>
      <div class="fld"><label>ID asignado</label><input class="inp" id="tId" value="ID-0${TRABAJADORES.length + 1}" readonly style="opacity:.8"></div>
      <button class="btn primary" onclick="nuevoTrabajador()">${ico('save')} Guardar trabajador</button>
      <div class="help"><span class="i">${ico('bulb')}</span><span>El ID se asigna solo en orden. Aparece en el formulario de seguimiento para asignar el trabajo.</span></div>
    </div>
  </div></div>`;
}
function toggleTrab(id) { const t = TRABAJADORES.find(x => x.id === id); t.activo = !t.activo; persist(); render(); toast(t.activo ? 'Activado' : 'Pausado'); }
function nuevoTrabajador() {
  const n = $('#tNombre').value.trim();
  if (!n) return toast('Escribe el nombre');
  const id = 'ID-' + String(TRABAJADORES.length + 1).padStart(2, '0');
  TRABAJADORES.push({ id, nombre: n, rol: $('#tRol').value || 'Taller', activo: true });
  persist();
  toast('Trabajador ' + id + ' registrado'); render();
}

/* =========================================================
   18 · INICIO
   ========================================================= */
function renderInicio() {
  const hoy = hoyKey();
  const mes = cobradoMes(0);
  const adeudos = PEDS.filter(p => p.entregado && p.cobrado < p.total);
  const totalAdeudo = adeudos.reduce((a, p) => a + (p.total - p.cobrado), 0);
  const entHoy = PEDS.filter(p => !p.entregado && p.fechaEntrega === hoy);
  const av = avisosHoy();
  const seg = COTS.filter(c => ['Seguimiento', 'En espera', 'Pendiente'].includes(c.estado));

  set('#iniNombre', yo().nombre.split(' ')[0]);
  set('#iniCobrado', mxn(mes));
  set('#iniCobradoD', `${COBROS.filter(c => c.fecha.startsWith(hoy.slice(0, 7))).length} cobros · ${PEDS.filter(p => p.entregado).length} entregas`);
  set('#iniAdeudo', mxn(totalAdeudo));
  set('#iniAdeudoD', adeudos.length === 1 ? '1 pedido con saldo' : `${adeudos.length} pedidos con saldo`);
  set('#iniHoyEnt', String(entHoy.length));
  set('#iniHoyEntD', entHoy.length ? 'requieren acción hoy' : 'nada para hoy');
  set('#iniProc', String(PEDS.filter(p => !p.entregado).length));
  set('#iniSegN', String(seg.length));
  set('#iniAvisosN', `${av.length} de ${CFG.avisosDia}`);

  /* tarjeta de hoy: solo si hay algo urgente */
  const rojas = av.filter(a => a.nivel === 'red');
  const card = $('#iniHoyCard');
  if (card) {
    card.style.display = rojas.length ? '' : 'none';
    card.innerHTML = rojas.length ? `<div class="row" style="justify-content:space-between;margin-bottom:6px">
        <div class="lbl" style="margin:0;color:var(--bad-t)">Requiere tu atención</div>
        <span class="tag bd">${rojas.length}</span></div>
      ${rojas.map(a => `<div class="notice red" style="margin-top:6px">${ico('alert')}<span>${esc(a.txt)}</span></div>
        <div class="row wrap" style="gap:6px;margin-top:6px">
          ${a.pedId ? `<button class="btn xs danger" onclick="reagendar('${a.pedId}')">${ico('calendar')} Reagendar</button>
          <button class="btn xs ghost" onclick="marcarEntregado('${a.pedId}')">${ico('check')} Ya se entregó</button>` : ''}
          ${a.tipo === 'adeudo' && a.pedId ? `<button class="btn xs ghost" onclick="cobrarPedido('${a.pedId}')">${ico('cash')} Cobrar</button>` : ''}
        </div>`).join('')}` : '';
  }

  /* lista corta de avisos (máx 3 en inicio) */
  const lista = av.slice(0, 3);
  $('#iniAvisos').innerHTML = lista.length ? lista.map(a => `<div class="a ${a.nivel}">
      <span class="ts">${hhmm(a.ts)}</span>
      <span class="tx">${esc(a.corto)}</span>
      <button class="btn xs ghost" style="width:auto" onclick="atender('${a.id}')">${esc(a.accion)}</button>
    </div>`).join('')
    : `<div class="row" style="gap:10px"><span class="tag ok">${ico('shield')} al día</span>
      <div class="hint" style="margin:0">Sin pendientes. Los recordatorios aparecen 24 h antes de la entrega.</div></div>`;

  /* equipo */
  $('#iniEquipo').innerHTML = TRABAJADORES.filter(t => t.activo).map(t =>
    `<div class="row" style="gap:7px">${idTag(t.id, t.id === SESION)}<span style="font-size:12px">${esc(t.nombre)}</span>
      <span class="hint" style="margin:0;font-size:10.5px">· ${esc(t.rol)}</span></div>`).join('');
  pintarInstalar();
}
/* punto rojo en la pestaña Pedidos cuando hay algo urgente */
function pintarBadges() {
  const rojas = alertaRoja().length;
  const dot = $('#navPedidosDot'); if (dot) dot.style.display = rojas ? '' : 'none';
  const badge = $('#badgeAvisos'); if (badge) badge.style.display = avisosHoy().some(a => a.nivel === 'red') ? '' : 'none';
  const sub = $('#iniSub');
  if (sub) {
    const d = new Date();
    sub.textContent = `${['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][d.getDay()]} ${d.getDate()} de ${MESES_L[d.getMonth()].toLowerCase()} · ${PEDS.filter(p => !p.entregado).length} pedidos activos`;
  }
}
function set(sel, val) { const el = $(sel); if (el) el.textContent = val; }
function atender(avisoId) {
  const a = avisosHoy().find(x => x.id === avisoId);
  if (!a) return;
  if (a.pedId && (a.tipo === 'entrega-hoy' || a.tipo === 'entrega-24')) return verPedido(a.pedId);
  if (a.pedId && a.tipo === 'adelanto') return registrarAdelanto(a.pedId);
  if (a.pedId && a.tipo === 'adeudo') return cobrarPedido(a.pedId);
  if (a.tipo === 'perdida') { go('dinero'); setDinTab('perd'); }
}

/* =========================================================
   19 · INSTALAR PWA + ARRANQUE
   ========================================================= */
function pintarInstalar() {
  const box = $('#instalarBox'); if (!box) return;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) { box.innerHTML = '<div class="meta">App instalada en este dispositivo.</div>'; return; }
  box.innerHTML = `<div class="row" style="gap:10px;align-items:flex-start">
    <div style="color:var(--cyan)">${ico('mobile')}</div>
    <div class="sp"><div style="font-weight:750;font-size:13.5px">Instalar en el celular</div>
      <div class="hint" style="margin-top:3px">Menú del navegador → “Agregar a pantalla de inicio”. Funciona sin señal.</div></div>
    <button class="btn xs primary" style="width:auto" onclick="instalar()">Instalar</button></div>`;
}
async function instalar() {
  if (window.__deferred) { window.__deferred.prompt(); await window.__deferred.userChoice; window.__deferred = null; toast('Instalando…'); }
  else toast('En iPhone: Compartir → “Agregar a inicio”. En Android: menú ⋮ → “Instalar app”.');
}

function render() {
  renderInicio();
  pintarBadges();
  renderCotizaciones();
  renderProductos();
  renderPedidos();
  renderDinero();
  renderAjustes();
  renderCotizar();
}
function boot() {
  try { if (localStorage.getItem('elcubo.txtlg') === '1') document.documentElement.classList.add('txt-lg'); } catch (e) { }
  const habia = cargarLocal();
  setTema(MARCA.tema || 'cyan', false);
  pintarMarca();
  document.body.classList.toggle('dev', DEV_MODE);
  const mp = $('#modePill');
  if (mp) { mp.textContent = DEV_MODE ? 'Modo avanzado' : 'Modo simple'; mp.classList.toggle('on', DEV_MODE); }
  /* fecha del encabezado */
  const d = new Date();
  const sub = document.querySelector('#s-inicio .sub');
  if (sub) sub.textContent = `${['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][d.getDay()]} ${d.getDate()} de ${MESES_L[d.getMonth()].toLowerCase()} · taller con ${TRABAJADORES.filter(t => t.activo).length} personas`;
  go('cotizar');
  if (habia) toast('Datos guardados en este teléfono restaurados');
  setSync('online');
  persist();
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__deferred = e; });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
  /* nube: configuración, estado y primera subida */
  arrancarNube();
}
/** conecta el indicador con la capa de nube real */
async function arrancarNube() {
  const C = window.CuboCloud;
  if (!C) { setSync(navigator.onLine ? 'offline' : 'offline'); return; }
  window.addEventListener('cubo:nube', e => {
    const d = e.detail;
    setSync(d.state);
    const p = $('#syncPill');
    if (p) p.title = d.enabled
      ? `Supabase · ${d.state === 'online' ? 'todo subido' : d.state === 'pending' ? d.pending + ' cambio(s) en cola' : 'sin conexión, se guarda local'}`
      : 'Datos guardados solo en este teléfono';
  });
  await C.init();
  setSync(C.state);
  if (C.cfg.enabled) {
    const remoto = await C.pull();
    const local = localStorage.getItem(LS_KEY);
    if (remoto && remoto.payload && !local) {
      aplicarSnapshot(remoto.payload, 'nube');
      toast('Datos traídos de la nube');
    } else if (remoto && remoto.payload && local) {
      const dl = JSON.parse(local);
      if (remoto.updatedAt && dl.ts && new Date(remoto.updatedAt).getTime() > dl.ts + 1500) {
        aplicarSnapshot({ ...remoto.payload, DRAFT: dl.DRAFT }, 'nube');
        toast('Nube más reciente aplicada');
      }
    }
    C.flush();
  }
}
document.addEventListener('DOMContentLoaded', boot);
window.addEventListener('pagehide', persist);
window.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });

/* exponer al HTML */
Object.assign(window, {
  go, toast, closeSheet, openSheet, setSync, syncTap,
  setProdTab, setDinTab, setDinero, setAjustes, setCant, stepCant, togAcabado, setDim, pickModel,
  guardarCotizacion, copiarMensaje, imprimirCot, verCot, aceptarCot, perderCot, cerrarPerder,
  verPedido, avanzarPedido, marcarEntregado, confirmarEntrega, registrarAdelanto, confirmarAdelanto,
  reagendar, confirmarReagenda, cobrarPedido, confirmarCobro, renderPedSheet, fillSet, guardarFill,
  toggleContar, guardarModelo, capturarCobro, guardarPerdida, toggleTrab, nuevoTrabajador, atender,
  instalar, pintarInstalar, render, renderProductos, renderAjustes, renderDinero, renderCotizar,
  addDias, persistSoon, pintarMini, toggleDev, setAjustesAvanzado, renderAjustesAvanzado, persist, borrarLocal, exportarJSON, importarJSON,
  stepDim, setPrecioManual, fillToggle, pintarBadges, previewAjustes, pintarPreviewAjustes,
  setTema, temaActual, pintarMarca, setMarca, cargarLogo, quitarLogo, renderTaller, pintarTaller, renderTema,
  renderNube, guardarNube, olvidarNube, probarNube, forzarSync, traerNube, toggleTextoGrande, copiarGuiaVercel,
  arrancarNube, aplicarSnapshot, snapshot,
  renderCotizaciones, renderPedidos, renderInicio, calcCot, precioPieza, costoPieza, modelById,
  get DRAFT() { return DRAFT; }, set DRAFT(v) { DRAFT = v; },
  renderProdVender, venderDesdeProducto, renderCotCatalogo, renderCotResultado, renderCotMedidas, renderCotAcabados, guardarCotizacion
});
