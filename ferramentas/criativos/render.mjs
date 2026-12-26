// Gera o criativo "Quem fundou essas marcas?" a partir de uma pauta JSON.
// Uso: node ferramentas/criativos/render.mjs pautas/<segmento>.json [--rascunho]
// --rascunho: desenha um espaço reservado no lugar de foto/logo que ainda não existe.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const DIR = import.meta.dirname;
const args = process.argv.slice(2);
const rascunho = args.includes('--rascunho');
const arq = args.find(a => !a.startsWith('--'));
if (!arq) throw new Error('Informe a pauta: node render.mjs pautas/<segmento>.json');
const pautaPath = [path.resolve(arq), path.join(DIR, arq)].find(fs.existsSync);
if (!pautaPath) throw new Error(`Pauta não encontrada: ${arq}`);
const pauta = JSON.parse(fs.readFileSync(pautaPath, 'utf8'));
if (pauta.itens?.length !== 8) throw new Error('A pauta precisa ter exatamente 8 itens.');

const MIME = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const faltando = [];
function asset(pasta, nome, cor) {
  const f = nome && path.join(DIR, pasta, nome);
  if (!f || !fs.existsSync(f)) { faltando.push(`${pasta}/${nome || '(não informado)'}`); return null; }
  let buf = fs.readFileSync(f);
  if (cor && f.endsWith('.svg')) buf = Buffer.from(buf.toString().replace('<svg', `<svg fill="${cor}"`));
  return `data:${MIME[path.extname(f).toLowerCase()]};base64,${buf.toString('base64')}`;
}
const itens = pauta.itens.map(i => ({
  ...i,
  fotos: i.fotoPronta ? [] : (i.fotos?.length ? i.fotos : [null]).map(f => asset('fotos', f)),
  fotoPronta: i.fotoPronta ? asset('fotos', i.fotoPronta) : null,
  logo: asset('logos', i.logo, i.cor),
}));
if (faltando.length && !rascunho) throw new Error(`Arquivos faltando:\n  ${faltando.join('\n  ')}`);

const fonte = fs.readFileSync(path.join(DIR, 'fontes/google-sans-flex.woff2')).toString('base64');
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:G;src:url(data:font/woff2;base64,${fonte});font-weight:1 1000;font-stretch:25% 151%}
body{margin:0}text{font-family:G;white-space:pre;fill:#0a0a0a;font-optical-sizing:none;font-variation-settings:"opsz" 18}
</style><svg id="c" xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"></svg>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
  await page.setContent(html);
  await page.evaluate(desenhar, { ...pauta, itens });
  const nome = path.basename(pautaPath, '.json');
  const out = path.join(DIR, 'saida', `${nome}.png`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out });
  console.log(out);
  if (faltando.length) console.log(`RASCUNHO, faltam:\n  ${faltando.join('\n  ')}`);
} finally { await browser.close(); }

// ---------- roda dentro do navegador ----------
async function desenhar(p) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('c');
  const el = (t, a, pai = svg) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); pai.append(e); return e; };
  await document.fonts.load('400 20px G');
  const VERDE = '#D6F50A';
  el('rect', { width: 1080, height: 1350, fill: '#F8F3E9' });

  // Título. O trecho entre [colchetes] recebe o risco verde.
  const [l1, l2] = p.titulo ?? ['Quem fundou', 'essas [marcas]?'];
  const T = { x: 182.50, 'font-size': 116.5, 'font-weight': 365, 'font-stretch': '89%' };
  el('text', { ...T, y: 267.5, 'letter-spacing': -1.10, 'word-spacing': -2.50 }).textContent = l1;
  const t2 = el('text', { ...T, y: 364.5, 'letter-spacing': -5.19, 'word-spacing': 5.00 });
  const m = l2.match(/^(.*)\[(.+)\](.*)$/);
  t2.textContent = m ? m[1] + m[2] + m[3] : l2;
  if (m) {
    const x0 = t2.getStartPositionOfChar(m[1].length).x, x1 = t2.getEndPositionOfChar(m[1].length + m[2].length - 1).x;
    // desenhado sobre "marcas" (462 a 775) e esticado se a palavra mudar
    el('path', { fill: VERDE, transform: `translate(${x0 + 1} 0) scale(${(x1 - x0) / 318} 1) translate(-456 0)`,
      d: 'M451.2 397.8C448.8 397 449.4 393 453.6 391.6C486 385 540 380.6 592 378.4C654 376 706 377.6 762 381.6C704 380.6 652 380.8 596 383C545 385.4 500 390.6 451.2 397.8Z' });
  }
  el('text', { x: 188, y: 412.4, 'font-size': 13.6, 'letter-spacing': 6.1 }).textContent = p.handle ?? '@JUNIORSTURMER';

  // Fios
  const L = [433, 622, 807, 992, 1175];
  for (const y of L) el('rect', { x: 160, y: y - 1, width: 760, height: 1, fill: '#D9D5CA' });
  el('rect', { x: 539.5, y: 433, width: 1, height: 722, fill: '#DDD9CE' });

  const BASE = [574, 760, 940, 1125], SETA = [509.5, 692.5, 877.5, 1059.5], LOGO = [507, 694.5, 878.5, 1060], TXT = [599.5, 784.5, 969.5, 1147.5];
  const COL = [{ esq: 160, solo: 262, seta1: 347.5, seta2: 372.5, logo: 443, nome: 187 }, { esq: 541, solo: 645, seta1: 744.5, seta2: 776.5, logo: 842, nome: 567.5 }];
  const carregar = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };

  // Recorta as margens transparentes do logo para medir só o desenho.
  async function aparar(src) {
    const i = await carregar(src), k = 1200 / Math.max(i.naturalWidth || 300, i.naturalHeight || 300);
    const c = document.createElement('canvas'); c.width = Math.round((i.naturalWidth || 300) * k); c.height = Math.round((i.naturalHeight || 300) * k);
    const g = c.getContext('2d'); g.drawImage(i, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 12) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext('2d').drawImage(c, -x0, -y0); return { src: o.toDataURL(), w: o.width, h: o.height };
  }

  for (const [n, it] of p.itens.entries()) {
    const r = n >> 1, c = COL[n % 2], base = BASE[r];

    // Foto: PNG de 173 x 134 (x4) com cabeça centrada, vindo do recortar.py
    const id = `k${n}`, dupla = it.fotos.length > 1 || (it.fotoPronta && it.dupla);
    const larg = dupla ? (n % 2 ? 222 : 212) : 200;
    const cp = el('clipPath', { id }); el('rect', { x: c.esq, y: L[r], width: dupla ? larg : 206, height: base - L[r] }, cp);
    const g = el('g', { 'clip-path': `url(#${id})` });
    if (it.fotoPronta) {
      const i = await carregar(it.fotoPronta), k = 4;
      el('image', { href: it.fotoPronta, x: c.esq, y: base - i.naturalHeight / k, width: i.naturalWidth / k, height: i.naturalHeight / k }, g);
    }
    const centros = dupla ? [c.esq + 60, c.esq + 157] : [c.solo - 2];
    it.fotos.forEach((f, i) => {
      const e = (dupla ? 0.95 : 1) * (it.ajustes?.[i]?.escala ?? 1), w = 200 * e, h = 134 * e;
      const x = centros[i] - w / 2 + (it.ajustes?.[i]?.x ?? 0), y = base - h;
      if (f) el('image', { href: f, x, y, width: w, height: h }, g);
      else { el('circle', { cx: centros[i], cy: base - 82, r: 32, fill: '#CFCABD' }, g); el('path', { d: `M${centros[i] - 72} ${base}q8-42 72-42t72 42z`, fill: '#CFCABD' }, g); }
    });

    // Logo: mesma área visual para todos, com teto de largura e altura
    let logoEsq = c.logo - 60;
    if (it.logo) {
      const l = await aparar(it.logo); let h = Math.sqrt(6300 / (l.w / l.h)), w = h * l.w / l.h;
      const lim = Math.min(1, 152 / w, 90 / h) * (it.escalaLogo ?? 1); w *= lim; h *= lim;
      logoEsq = c.logo - w / 2;
      el('image', { href: l.src, x: logoEsq, y: LOGO[r] - h / 2, width: w, height: h });
    } else el('rect', { x: c.logo - 55, y: LOGO[r] - 28, width: 110, height: 56, rx: 6, fill: 'none', stroke: '#CFCABD', 'stroke-dasharray': '4 4' });

    // Seta: recua quando o logo é largo
    const sx = Math.min(dupla ? c.seta2 : c.seta1, logoEsq - 24);
    el('path', { d: `M${sx - 10} ${SETA[r]}h19.5m-8.5-8.5l8.5 8.5l-8.5 8.5`, fill: 'none', stroke: VERDE, 'stroke-width': 1.7 });

    // Legendas
    const nomes = [].concat(it.nome);
    nomes.forEach((t, i) => { el('text', { x: c.nome, y: TXT[r] - (nomes.length > 1 ? [6.5, 4.5, 7.5, 7][r] : 0) + i * 18.2 , 'font-size': 15.6, 'letter-spacing': -0.05 }).textContent = t; });
    const b = el('text', { x: c.logo - 0.5, y: TXT[r], 'text-anchor': 'middle', 'font-size': 15.5, 'letter-spacing': 0.12 });
    el('tspan', { 'font-weight': 500 }, b).textContent = it.marca; el('tspan', {}, b).textContent = ` (${it.ano})`;
    if (b.getBBox().width > 160) console.warn('legenda larga: ' + it.marca);
  }
  el('text', { x: 538.5, y: 1202, 'text-anchor': 'middle', 'font-size': 14.8, 'letter-spacing': 1 }).textContent = p.rodape ?? 'Estratégia de marca pra quem precisa de direção';
}
