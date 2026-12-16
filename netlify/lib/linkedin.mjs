// LinkedIn do painel /metricas. O LinkedIn não libera API para perfil pessoal, então os dados
// entram pelos arquivos que o próprio LinkedIn exporta (Análises > Exportar, .xlsx ou .csv).
// O navegador lê a planilha e manda as abas como linhas; aqui cada aba é interpretada pelo
// conteúdo (cabeçalhos em português ou inglês) e somada ao histórico guardado no Netlify Blobs.
// Importar o mesmo período de novo só atualiza os números: nada duplica.
import { getStore } from '@netlify/blobs';
import { dadosNewsletter } from './newsletter.mjs';

const loja = () => getStore({ name: 'painel-linkedin', consistency: 'strong' });
const VAZIO = () => ({ diario: {}, seguidores: {}, posts: {}, publico: null, periodos: [], manual: [], importacoes: [] });

// ---------- texto, números e datas ----------
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const vazio = (c) => c === null || c === undefined || String(c).trim() === '';
export function inteiro(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v) : null;
  const s = String(v ?? '').replace(/[\s.,]/g, '').replace(/[^\d-]/g, '');
  if (!s || s === '-') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
export function fracao(v) {
  if (typeof v === 'number') return v > 1 ? v / 100 : v;
  const s = String(v ?? '').trim();
  if (!s) return null;
  const temPct = s.includes('%');
  const n = Number(s.replace('%', '').replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  return temPct || n > 1 ? n / 100 : n;
}
const ymd = (a, m, d) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const dataValida = (a, m, d) => a >= 2003 && a <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31;
// número de série do Excel (dias desde 30/12/1899)
function deSerie(n) {
  if (!(n > 30000 && n < 80000)) return '';
  const d = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 864e5);
  return d.toISOString().slice(0, 10);
}
// ordem dia/mês do arquivo: decide pelos próprios valores; empate vai pelo idioma dos cabeçalhos
export function ordemDatas(textos, emPortugues) {
  let dm = false, md = false;
  for (const t of textos) {
    const m = String(t).match(/^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
    if (!m) continue;
    if (Number(m[1]) > 12) dm = true;
    if (Number(m[2]) > 12) md = true;
  }
  if (dm && !md) return 'dm';
  if (md && !dm) return 'md';
  return emPortugues ? 'dm' : 'md';
}
export function lerData(v, ordem) {
  if (typeof v === 'number') return deSerie(v);
  const s = String(v ?? '').trim();
  if (!s) return '';
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return dataValida(+m[1], +m[2], +m[3]) ? ymd(+m[1], +m[2], +m[3]) : '';
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (m) {
    let a = +m[3]; if (a < 100) a += 2000;
    const [d, mes] = ordem === 'dm' ? [+m[1], +m[2]] : [+m[2], +m[1]];
    return dataValida(a, mes, d) ? ymd(a, mes, d) : '';
  }
  if (/^\d{5}(\.\d+)?$/.test(s)) return deSerie(Number(s));
  const t = Date.parse(s);
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : '';
}

// ---------- reconhecimento das colunas ----------
const COL = {
  data: (h) => /^(date|data|dia|day)$/.test(h),
  publicado: (h) => /publish|publica|post date|data da pub|data de pub/.test(h),
  url: (h) => /url|link/.test(h),
  impressoes: (h) => /impress/.test(h),
  engajamentos: (h) => /engaj|engag/.test(h),
  novosSeg: (h) => /novos seguidores|new followers|seguidores novos|seguidores ganhos|followers gained|ganho de seguidores|net followers|seguidores liquidos/.test(h),
  totalSeg: (h) => /^(total de seguidores|seguidores no total|total followers|seguidores|followers|total)$/.test(h),
  alcance: (h) => /members reached|membros alcan|usuarios alcan|alcance|reach/.test(h),
  // colunas extras da lista "Publicações mais recentes"
  tipo: (h) => /^(tipo de publicacao|post type|tipo)$/.test(h),
  visualizacoes: (h) => /^(visualizacoes|views|article views|visualizacoes do artigo)$/.test(h),
  enviosEmail: (h) => /envios de e.?mails?|e.?mails? enviad|email sends/.test(h),
  aberturaEmail: (h) => /taxa de abertura|open rate/.test(h),
  segGanhos: (h) => /seguidores conquistados|seguidores ganhos|followers gained|new followers/.test(h),
  visitasPerfil: (h) => /visualizacoes do perfil|visitas ao perfil|profile views/.test(h),
  reacoes: (h) => /^(reacoes|reactions)$/.test(h),
  comentarios: (h) => /^(comentarios|comments)$/.test(h),
  compartilhamentos: (h) => /^(compartilhamentos|reposts|shares)$/.test(h),
  salvos: (h) => /^(salvamentos|salvos|saves)$/.test(h),
  enviosMsg: (h) => /^(envios|sends)$/.test(h),
  cliques: (h) => /acessos a links|link clicks|cliques/.test(h),
  valor: (h) => /^(value|valor)$/.test(h),
  pct: (h) => /percent|porcent|%/.test(h),
};
const PORTUGUES = /impressoes|engajamentos|seguidores|publicacao|dados demograficos|desempenho|membros/;
const CATEGORIAS = [
  ['cargos', /job title|cargo/], ['setores', /industr|setor/], ['senioridade', /seniori|nivel de experiencia/],
  ['porte', /company size|tamanho da empresa|porte/], ['localizacao', /location|localiza|local/], ['empresas', /^compan|^empresa/],
];
const categoria = (t) => { const h = norm(t); const c = CATEGORIAS.find(([, re]) => re.test(h)); return c ? c[0] : h.slice(0, 40); };

export function interpretar(abas) {
  const r = { diario: {}, seguidores: {}, posts: {}, publico: {}, periodo: null, reconhecido: [] };
  for (const [nomeAba, linhasBrutas] of Object.entries(abas || {})) {
    const linhas = (Array.isArray(linhasBrutas) ? linhasBrutas : []).slice(0, 3000).map((l) => (Array.isArray(l) ? l.slice(0, 40) : []));
    const textos = linhas.flat().filter((c) => typeof c === 'string');
    const emPt = PORTUGUES.test(norm(textos.slice(0, 200).join(' ')));
    const ordem = ordemDatas(textos, emPt);
    let usada = false;

    for (let k = 0; k < linhas.length; k++) {
      const cab = linhas[k].map(norm);
      const achar = (f, desde = 0) => cab.findIndex((h, idx) => idx >= desde && h && f(h));

      // total de seguidores: "Total followers on 12/15/2025: | 1.234"
      cab.forEach((h, idx) => {
        if (!/total (de )?seguidores|total followers|seguidores no total/.test(h)) return;
        // o número pode vir na célula ao lado ou dentro do mesmo texto: "Total followers on 8/21/2025: 5086"
        const noTexto = String(linhas[k][idx]).match(/:\s*([\d.,\s]+)\s*$/);
        const num = noTexto ? inteiro(noTexto[1]) : linhas[k].slice(idx + 1).map(inteiro).find((v) => v !== null);
        if (num === undefined || num === null) return;
        const dt = lerData((String(linhas[k][idx]).match(/(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}-\d{2}-\d{2})/) || [])[1] || '', ordem) || new Date().toISOString().slice(0, 10);
        r.seguidores[dt] = num; usada = true;
      });

      // desempenho geral do período: "Overall Performance | 11/16/2025 - 12/15/2025", "Impressions | 1234"
      if (/overall performance|desempenho geral|desempenho total/.test(cab[0] || '') && linhas[k][1]) {
        const partes = String(linhas[k][1]).split(/\s+[-–]\s+|\s+a\s+|\s+to\s+/);
        const ini = lerData(partes[0], ordem), fim = lerData(partes[1], ordem);
        if (ini && fim) { r.periodo = { ini, fim }; usada = true; }
      }
      if (r.periodo && cab.length >= 2 && cab[0] && inteiro(linhas[k][1]) !== null && !linhas[k].slice(2).some((c) => !vazio(c))) {
        if (COL.impressoes(cab[0])) r.periodo.impressoes = inteiro(linhas[k][1]);
        else if (COL.alcance(cab[0])) r.periodo.alcance = inteiro(linhas[k][1]);
      }

      // série diária: Data | Impressões | Engajamentos  ou  Data | Novos seguidores
      const iData = achar(COL.data);
      const iUrl = achar(COL.url);
      if (iData >= 0 && iUrl < 0) {
        const cols = {};
        for (const kk of ['impressoes', 'engajamentos', 'novosSeg']) { const idx = achar(COL[kk]); if (idx >= 0) cols[kk] = idx; }
        const iTotal = achar(COL.totalSeg);
        if (Object.keys(cols).length || iTotal >= 0) {
          const totais = [];
          let achou = false;
          for (let j = k + 1; j < linhas.length; j++) {
            const dt = lerData(linhas[j][iData], ordem);
            // linha em branco logo depois do cabeçalho é normal na exportação; depois dos dados, encerra a tabela
            if (!dt) { if (vazio(linhas[j][iData])) { if (achou || j > k + 3) break; continue; } continue; }
            achou = true;
            const dia = r.diario[dt] || (r.diario[dt] = {});
            for (const [kk, idx] of Object.entries(cols)) { const v = inteiro(linhas[j][idx]); if (v !== null) dia[kk] = v; }
            if (iTotal >= 0) { const v = inteiro(linhas[j][iTotal]); if (v !== null) { r.seguidores[dt] = v; totais.push([dt, v]); } }
          }
          // só o total por dia (sem coluna de novos): os novos seguidores saem da diferença entre um dia e o anterior
          if (cols.novosSeg === undefined && totais.length > 1) {
            totais.sort((a, b) => a[0].localeCompare(b[0]));
            for (let t = 1; t < totais.length; t++) { const dif = totais[t][1] - totais[t - 1][1]; r.diario[totais[t][0]].novosSeg = Math.max(0, dif); }
          }
          usada = true;
          continue;
        }
      }

      // publicações: URL | Data de publicação | Engajamentos (às vezes duas tabelas lado a lado)
      if (iUrl >= 0 && achar(COL.publicado) >= 0) {
        let inicio = 0;
        while (true) {
          const u = achar(COL.url, inicio);
          if (u < 0) break;
          const p = achar(COL.publicado, u + 1);
          const metricaIdx = [p + 1, p + 2, u + 1, u + 2].find((idx) => idx > u && cab[idx] && (COL.impressoes(cab[idx]) || COL.engajamentos(cab[idx])));
          if (p < 0 || metricaIdx === undefined) { inicio = u + 1; continue; }
          const campo = COL.impressoes(cab[metricaIdx]) ? 'impressoes' : 'engajamentos';
          // a tabela vai até a próxima coluna de URL (duas tabelas lado a lado) ou até o fim
          const proxUrl = achar(COL.url, u + 1);
          const fimTabela = proxUrl > u ? proxUrl : cab.length;
          const extras = {};
          for (const kk of ['tipo', 'alcance', 'visualizacoes', 'enviosEmail', 'aberturaEmail', 'segGanhos', 'visitasPerfil', 'reacoes', 'comentarios', 'compartilhamentos', 'salvos', 'enviosMsg', 'cliques']) {
            const idx = cab.findIndex((h, ix) => ix > p && ix < fimTabela && ix !== metricaIdx && h && COL[kk](h));
            if (idx >= 0) extras[kk] = idx;
          }
          let achou = false;
          for (let j = k + 1; j < linhas.length; j++) {
            const url = String(linhas[j][u] ?? '').trim();
            if (!/^https?:\/\//i.test(url)) { if (!url) { if (achou || j > k + 3) break; continue; } continue; }
            achou = true;
            const chave = url.split('?')[0].replace(/\/$/, '');
            const post = r.posts[chave] || (r.posts[chave] = { url: chave });
            const dt = lerData(linhas[j][p], ordem);
            if (dt) post.data = dt;
            const v = inteiro(linhas[j][metricaIdx]);
            if (v !== null) post[campo] = v;
            for (const [kk, idx] of Object.entries(extras)) {
              const bruto = linhas[j][idx];
              if (vazio(bruto)) continue;
              if (kk === 'tipo') { post.tipo = String(bruto).trim().slice(0, 40); continue; }
              if (kk === 'aberturaEmail') { const f = fracao(bruto); if (f !== null) post.aberturaEmail = f; continue; }
              const x = inteiro(bruto);
              if (x !== null) post[kk] = x;
            }
            // engajamentos da publicação quando a lista não traz o total: soma das interações
            if (post.engajamentos === undefined && ['reacoes', 'comentarios', 'compartilhamentos'].some((kk) => post[kk] !== undefined)) post.engajamentos = (post.reacoes || 0) + (post.comentarios || 0) + (post.compartilhamentos || 0) + (post.salvos || 0) + (post.enviosMsg || 0) + (post.cliques || 0);
          }
          usada = true;
          inicio = fimTabela > metricaIdx ? fimTabela : metricaIdx + 1;
        }
        continue;
      }

      // público: Categoria | Valor | Porcentagem
      const iValor = achar(COL.valor), iPct = achar(COL.pct);
      if (iValor >= 0 && iPct >= 0) {
        let cat = '';
        for (let j = k + 1; j < linhas.length; j++) {
          const l = linhas[j];
          if (l.every(vazio)) break;
          if (!vazio(l[0]) && iValor > 0) cat = categoria(l[0]);
          const nome = String(l[iValor] ?? '').trim();
          const f = fracao(l[iPct]);
          if (!nome || f === null || !cat) continue;
          (r.publico[cat] = r.publico[cat] || []).push([nome.slice(0, 80), Math.round(f * 1000) / 10]);
        }
        usada = true;
      }
    }
    if (usada) r.reconhecido.push(nomeAba);
  }
  return r;
}

// ---------- gravação ----------
// Cada arquivo importado fica guardado à parte (imp/<id>) e o histórico em "dados" é refeito a partir deles.
// Assim dá para apagar um relatório sem perder os outros. Os registros manuais ficam fora disso.
// Importações feitas antes desta versão formam uma camada única ("legado").
async function ler() { return { ...VAZIO(), ...((await loja().get('dados', { type: 'json' })) || {}) }; }
const gravar = (d) => loja().setJSON('dados', d);
const novoId = () => `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function aplicarCamada(d, r) {
  for (const [dt, v] of Object.entries(r.diario || {})) d.diario[dt] = { ...(d.diario[dt] || {}), ...v };
  Object.assign(d.seguidores, r.seguidores || {});
  for (const [url, p] of Object.entries(r.posts || {})) d.posts[url] = { ...(d.posts[url] || {}), ...p };
  if (r.publico && Object.keys(r.publico).length) d.publico = { em: r.publicoEm || new Date().toISOString().slice(0, 10), cats: r.publico };
  if (r.periodo && r.periodo.ini) { d.periodos = d.periodos.filter((x) => !(x.ini === r.periodo.ini && x.fim === r.periodo.fim)); d.periodos.unshift(r.periodo); }
}

// guarda o que já existia antes desta versão como uma camada, uma única vez
async function garantirLegado(d) {
  if (d.versao >= 2) return;
  if (d.importacoes.length) {
    await loja().setJSON('legado', { diario: d.diario, seguidores: d.seguidores, posts: d.posts, publico: d.publico ? d.publico.cats : null, publicoEm: d.publico ? d.publico.em : null, periodos: d.periodos });
    d.importacoes = d.importacoes.map((x) => ({ ...x, id: x.id || 'legado', legado: true }));
  }
  d.versao = 2;
}

async function refazer(d) {
  const novo = { ...VAZIO(), manual: d.manual, importacoes: d.importacoes, versao: 2 };
  const legado = d.importacoes.some((x) => x.legado) ? await loja().get('legado', { type: 'json' }) : null;
  if (legado) { aplicarCamada(novo, { ...legado, periodo: null }); (legado.periodos || []).forEach((pp) => aplicarCamada(novo, { periodo: pp })); }
  const ordem = [...d.importacoes].filter((x) => !x.legado).sort((x, y) => x.em - y.em);
  for (const imp of ordem) {
    const r = await loja().get(`imp/${imp.id}`, { type: 'json' });
    if (r) aplicarCamada(novo, r);
  }
  for (const m of [...d.manual].reverse()) if (m.seguidores !== undefined) novo.seguidores[m.data] = m.seguidores;
  novo.periodos = novo.periodos.slice(0, 60);
  return novo;
}

export async function importar({ arquivo, abas }) {
  const r = interpretar(abas);
  const nDias = Object.keys(r.diario).length, nPosts = Object.keys(r.posts).length, nSeg = Object.keys(r.seguidores).length, nPub = Object.keys(r.publico).length;
  if (!nDias && !nPosts && !nSeg && !nPub && !r.periodo) throw new Error('Não reconheci dados do LinkedIn nesse arquivo. Use o arquivo exportado em Análises (publicações ou seguidores), sem editar.');
  const d = await ler();
  await garantirLegado(d);
  const id = novoId();
  const datas = Object.keys(r.diario).sort();
  const diasNovos = Object.values(r.diario).filter((x) => x.novosSeg !== undefined).length;
  const resumo = { id, em: Date.now(), arquivo: String(arquivo || 'arquivo').slice(0, 120), dias: nDias, posts: nPosts, seguidores: nSeg, publico: nPub, diasNovosSeg: diasNovos, de: datas[0] || '', ate: datas[datas.length - 1] || '', abas: r.reconhecido };
  await loja().setJSON(`imp/${id}`, { diario: r.diario, seguidores: r.seguidores, posts: r.posts, publico: nPub ? r.publico : null, publicoEm: new Date().toISOString().slice(0, 10), periodo: r.periodo });
  d.importacoes = [resumo, ...d.importacoes].slice(0, 60);
  await gravar(await refazer(d));
  return resumo;
}

// apaga um relatório importado e refaz o histórico com os que sobraram
export async function apagarImportacao(id) {
  const d = await ler();
  await garantirLegado(d);
  const alvo = d.importacoes.find((x) => x.id === id);
  if (!alvo) throw new Error('Relatório não encontrado');
  if (alvo.legado) { d.importacoes = d.importacoes.filter((x) => !x.legado); await loja().delete('legado'); }
  else { d.importacoes = d.importacoes.filter((x) => x.id !== id); await loja().delete(`imp/${id}`); }
  await gravar(await refazer(d));
}

// apaga todos os relatórios importados (os registros manuais continuam)
export async function limparImportacoes() {
  const d = await ler();
  const ids = d.importacoes.map((x) => x.id).filter(Boolean);
  await Promise.all([...ids.map((id) => loja().delete(`imp/${id}`)), loja().delete('legado')]);
  d.importacoes = [];
  d.versao = 2;
  await gravar(await refazer(d));
}

export async function registrarManual(m) {
  const data = /^\d{4}-\d{2}-\d{2}$/.test(String(m.data || '')) ? m.data : new Date().toISOString().slice(0, 10);
  const item = { data };
  for (const k of ['seguidores', 'newsletter', 'visitasPerfil', 'aparicoesBusca']) { const v = inteiro(m[k]); if (v !== null) item[k] = v; }
  if (Object.keys(item).length < 2) throw new Error('Preencha pelo menos um número');
  const d = await ler();
  await garantirLegado(d);
  d.manual = [item, ...d.manual.filter((x) => x.data !== data)].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 200);
  await gravar(await refazer(d));
}

export async function apagarManual(data) {
  const d = await ler();
  await garantirLegado(d);
  d.manual = d.manual.filter((x) => x.data !== data);
  await gravar(await refazer(d));
}

export async function limpar() {
  const d = await ler();
  const ids = d.importacoes.map((x) => x.id).filter(Boolean);
  await Promise.all([...ids.map((id) => loja().delete(`imp/${id}`)), loja().delete('legado'), loja().delete('dados')]);
}

// ---------- leitura para o painel ----------
export async function dadosLinkedin(diasSerie = 200) {
  const d = await ler();
  const hoje = new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()) + 'T00:00:00Z');
  const dias = Array.from({ length: diasSerie }, (_, k) => new Date(hoje.getTime() - (diasSerie - 1 - k) * 864e5).toISOString().slice(0, 10));
  const serie = (k) => dias.map((dt) => (d.diario[dt] && d.diario[dt][k]) || 0);
  const segDatas = Object.keys(d.seguidores).sort();
  const newsletter = await dadosNewsletter();
  const temDados = Boolean(Object.keys(d.diario).length || Object.keys(d.posts).length || segDatas.length || d.manual.length || d.publico);
  const diasCom = Object.keys(d.diario).sort();
  // histórico diário inteiro (até 2 anos), para cruzar períodos longos como "últimos 365 dias" da newsletter
  const completo = { de: diasCom.length ? diasCom[Math.max(0, diasCom.length - 730)] : '', impressoes: [], engajamentos: [], novosSeg: [] };
  if (completo.de) {
    for (let t = new Date(completo.de + 'T00:00:00Z'); t <= hoje; t = new Date(t.getTime() + 864e5)) {
      const dia = d.diario[t.toISOString().slice(0, 10)] || {};
      completo.impressoes.push(dia.impressoes || 0); completo.engajamentos.push(dia.engajamentos || 0); completo.novosSeg.push(dia.novosSeg || 0);
    }
  }
  return {
    diarioCompleto: completo,
    temDados,
    serie: { impressoes: serie('impressoes'), engajamentos: serie('engajamentos'), novosSeg: serie('novosSeg') },
    diarioDe: diasCom[0] || '', diarioAte: diasCom[diasCom.length - 1] || '',
    seguidores: segDatas.map((dt) => [dt, d.seguidores[dt]]),
    posts: Object.values(d.posts).sort((a, b) => String(b.data || '').localeCompare(String(a.data || ''))).slice(0, 400),
    publico: d.publico,
    periodos: d.periodos,
    manual: d.manual,
    importacoes: d.importacoes.slice(0, 60),
    newsletter,
  };
}
