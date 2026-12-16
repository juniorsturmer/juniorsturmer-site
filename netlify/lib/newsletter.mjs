// Newsletter Além do Logo (LinkedIn) no painel /metricas.
// O LinkedIn não exporta a análise da newsletter, então os números entram por prints:
// o painel manda as imagens para a leitura (leitor-prints.mjs), o Junior confere e salva.
// Guardado no Netlify Blobs (loja painel-linkedin, chave "newsletter"):
// - leituras: cada envio salvo (prints ou registro à mão), para poder apagar depois;
// - panoramas: a visão geral de um período (inscritos, visualizações, e-mail, engajamento);
// - edições: números de cada edição; cada leitura vira uma versão, a mais nova vale;
// - público: quem assina, da leitura mais recente que trouxe isso.
// As imagens não ficam guardadas: só os números conferidos.
import { getStore } from '@netlify/blobs';

const loja = () => getStore({ name: 'painel-linkedin', consistency: 'strong' });
const VAZIO = () => ({ leituras: [], panoramas: [], edicoes: {}, publico: null });

export const CAMPOS_PANORAMA = ['inscritos', 'novosInscritos', 'impressoes', 'alcance', 'visualizacoes', 'engajamentos', 'reacoes', 'comentarios', 'compartilhamentos', 'salvos', 'envios', 'aberturaEmail', 'novosSeguidores', 'visitasPerfil'];
export const CAMPOS_EDICAO = ['impressoes', 'alcance', 'visualizacoes', 'engajamentos', 'reacoes', 'comentarios', 'compartilhamentos', 'salvos', 'envios', 'aberturaEmail', 'novosInscritos', 'novosSeguidores', 'visitasPerfil'];
const CATS_PUBLICO = ['cargos', 'setores', 'senioridade', 'porte', 'localizacao', 'empresas'];

const hojeSP = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const dataOk = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
const txt = (v, max = 200) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const novoId = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// "1.234", "1,2 mil", "1.2K", 1234 → número inteiro; null se não houver número
export function numero(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? Math.round(v) : null;
  let s = String(v).toLowerCase().replace(/\s+/g, ' ').trim();
  let mult = 1;
  if (/(mil|k)\b/.test(s)) { mult = 1e3; s = s.replace(/(mil|k)\b/, ''); }
  else if (/(mi|m|milh[oõ]es?)\b/.test(s)) { mult = 1e6; s = s.replace(/(milh[oõ]es?|mi|m)\b/, ''); }
  s = s.replace(/[^\d.,]/g, '');
  if (!s) return null;
  if (mult > 1) s = s.replace(',', '.');
  else s = s.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');
  const n = Number(s) * mult;
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}
// taxa em porcentagem (38,5 ou "38,5%" ou 0,385) → fração 0..1
export function taxa(v) {
  if (v === null || v === undefined || v === '') return null;
  let n = typeof v === 'number' ? v : Number(String(v).replace('%', '').replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return null;
  if (n > 1) n /= 100;
  return n <= 1 ? Math.round(n * 10000) / 10000 : null;
}

function limparValores(o, campos) {
  const r = {};
  for (const k of campos) {
    const v = k === 'aberturaEmail' ? taxa(o && o[k]) : numero(o && o[k]);
    if (v !== null) r[k] = v;
  }
  return r;
}

export const chaveEdicao = (titulo, data) => norm(titulo).slice(0, 90) || (dataOk(data) ? `edicao ${data}` : '');

// confere e limpa uma leitura (vinda da IA ou do formulário de revisão)
export function limparLeitura(l) {
  const o = l && typeof l === 'object' ? l : {};
  const per = o.periodo || {};
  const periodo = { de: dataOk(per.de), ate: dataOk(per.ate), texto: txt(per.texto, 80) };
  if (periodo.de && periodo.ate && periodo.de > periodo.ate) [periodo.de, periodo.ate] = [periodo.ate, periodo.de];
  const panorama = limparValores(o.panorama, CAMPOS_PANORAMA);
  const vistas = new Set();
  const edicoes = (Array.isArray(o.edicoes) ? o.edicoes : []).slice(0, 60).map((e) => {
    const titulo = txt(e && e.titulo, 200);
    const data = dataOk(e && e.data);
    const chave = chaveEdicao(titulo, data);
    return { titulo, data, chave, ...limparValores(e, CAMPOS_EDICAO) };
  }).filter((e) => e.chave && !vistas.has(e.chave) && vistas.add(e.chave) && Object.keys(e).length > 3);
  let publico = null;
  if (o.publico && typeof o.publico === 'object') {
    const cats = {};
    for (const k of CATS_PUBLICO) {
      const itens = (Array.isArray(o.publico[k]) ? o.publico[k] : []).map((x) => (Array.isArray(x) ? [txt(x[0], 80), Number(String(x[1]).replace('%', '').replace(',', '.'))] : [txt(x && x.nome, 80), Number(String(x && x.pct).replace('%', '').replace(',', '.'))])).filter(([nome, v]) => nome && Number.isFinite(v) && v >= 0 && v <= 100).slice(0, 10);
      if (itens.length) cats[k] = itens.map(([nome, v]) => [nome, Math.round(v * 10) / 10]);
    }
    if (Object.keys(cats).length) publico = cats;
  }
  const avisos = (Array.isArray(o.avisos) ? o.avisos : []).map((a) => txt(a, 240)).filter(Boolean).slice(0, 8);
  return { periodo, panorama, edicoes, publico, avisos, dataCaptura: dataOk(o.dataCaptura) || hojeSP() };
}

async function ler() { return { ...VAZIO(), ...((await loja().get('newsletter', { type: 'json' })) || {}) }; }
const gravar = (d) => loja().setJSON('newsletter', d);

// valor atual da edição = soma das versões em ordem (a mais nova por cima)
function atualDaEdicao(ed) {
  const ordem = [...ed.versoes].sort((a, b) => a.em - b.em);
  const valores = {};
  ordem.forEach((v) => Object.assign(valores, v.valores));
  const ult = ordem[ordem.length - 1];
  return { ...valores, lidoEm: ult ? ult.em : 0 };
}

export async function salvarLeitura(entrada, origem = 'print') {
  const l = limparLeitura(entrada);
  const temPanorama = Object.keys(l.panorama).length > 0;
  if (!temPanorama && !l.edicoes.length && !l.publico) throw new Error('Nenhum número para salvar. Confira os campos.');
  const d = await ler();
  const id = novoId();
  const em = Date.now();
  if (temPanorama) {
    // o mesmo período lido de novo é juntado na leitura para o painel (o mais novo vale)
    d.panoramas.unshift({ id, em, data: l.dataCaptura, de: l.periodo.de, ate: l.periodo.ate, texto: l.periodo.texto, ...l.panorama });
    d.panoramas = d.panoramas.slice(0, 200);
  }
  for (const e of l.edicoes) {
    const { chave, titulo, data, ...valores } = e;
    const ed = d.edicoes[chave] || { chave, titulo, data, versoes: [] };
    if (titulo) ed.titulo = titulo;
    if (data) ed.data = data;
    ed.versoes = [...ed.versoes.filter((v) => v.leitura !== id), { leitura: id, em, titulo, data, valores }].slice(-8);
    d.edicoes[chave] = ed;
  }
  if (l.publico) d.publico = { cats: l.publico, em: l.dataCaptura, leitura: id };
  d.leituras.unshift({ id, em, origem: origem === 'manual' ? 'manual' : 'print', prints: Math.max(0, Math.min(20, Number(entrada && entrada.prints) || 0)), de: l.periodo.de, ate: l.periodo.ate, texto: l.periodo.texto, panorama: temPanorama, edicoes: l.edicoes.map((e) => e.titulo || e.data).slice(0, 12), nEdicoes: l.edicoes.length, publico: Boolean(l.publico) });
  d.leituras = d.leituras.slice(0, 200);
  await gravar(d);
  return { id };
}

export async function apagarLeitura(id) {
  const d = await ler();
  if (!d.leituras.some((x) => x.id === id)) throw new Error('Leitura não encontrada');
  d.leituras = d.leituras.filter((x) => x.id !== id);
  d.panoramas = d.panoramas.filter((p) => p.id !== id);
  for (const [k, ed] of Object.entries(d.edicoes)) {
    ed.versoes = ed.versoes.filter((v) => v.leitura !== id);
    if (!ed.versoes.length) { delete d.edicoes[k]; continue; }
    const ult = [...ed.versoes].sort((a, b) => b.em - a.em).find((v) => v.titulo) || {};
    if (ult.titulo) ed.titulo = ult.titulo;
    const comData = [...ed.versoes].sort((a, b) => b.em - a.em).find((v) => v.data);
    if (comData) ed.data = comData.data;
  }
  if (d.publico && d.publico.leitura === id) d.publico = null;
  await gravar(d);
}

export async function dadosNewsletter() {
  const d = await ler();
  const edicoes = Object.values(d.edicoes).map((ed) => ({
    chave: ed.chave, titulo: ed.titulo, data: ed.data, ...atualDaEdicao(ed),
    // como a edição evoluiu entre leituras (visualizações acumuladas)
    historico: [...ed.versoes].sort((a, b) => a.em - b.em).map((v) => ({ em: v.em, visualizacoes: v.valores.visualizacoes, impressoes: v.valores.impressoes })).filter((v) => v.visualizacoes !== undefined || v.impressoes !== undefined),
  })).sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')) || b.lidoEm - a.lidoEm);
  // leituras do mesmo período viram um panorama só, com o número mais novo de cada campo
  const grupos = new Map();
  [...d.panoramas].sort((a, b) => a.em - b.em).forEach((p) => {
    const k = p.de && p.ate ? `${p.de}|${p.ate}` : p.id;
    const g = grupos.get(k) || { ids: [] };
    const { id, ...resto } = p;
    Object.assign(g, resto);
    g.id = id;
    g.ids.push(id);
    grupos.set(k, g);
  });
  const panoramas = [...grupos.values()].sort((a, b) => b.em - a.em);
  return {
    temDados: Boolean(panoramas.length || edicoes.length || d.publico),
    panoramas,
    edicoes,
    publico: d.publico,
    leituras: d.leituras.slice(0, 60),
  };
}
