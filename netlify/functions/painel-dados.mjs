// Dados do painel /metricas. Só responde com sessão válida.
// Fontes ligadas: GA4 (site, blog, tempo real, sites que mandam visitas) e Search Console (buscas).
// Instagram e Google Alerts entram nas próximas etapas; até lá a tela usa dados de exemplo nessas partes.
import { sessaoValida, env, CABECALHOS_PRIVADOS } from '../lib/sessao.mjs';
import { ga4Lote, ga4TempoReal, ga4Dimensoes, searchConsole, linhas } from '../lib/google.mjs';
import { dadosPainel as dadosInstagram } from '../lib/instagram.mjs';
import { dadosPresenca, coletarSeVelho } from '../lib/presenca.mjs';
import { dadosBlog } from '../lib/blog-dados.mjs';
import { dadosCrm } from '../lib/crm.mjs';
import { dadosLinkedin } from '../lib/linkedin.mjs';
import { dadosReferencias as dadosReferenciasIg } from '../lib/referencias.mjs';

const json = (dados, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CABECALHOS_PRIVADOS } });

const DIAS_SERIE = 200;
const cache = new Map();
const CACHE_MS = 5 * 60 * 1000;

// ---------- datas no fuso de São Paulo ----------
function hojeSP() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const [a, m, d] = p.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}
const ymd = (d) => d.toISOString().slice(0, 10);
const menos = (d, dias) => new Date(d.getTime() - dias * 864e5);

function periodos(periodo) {
  const hoje = hojeSP();
  if (periodo === 'mes') {
    const dia = hoje.getUTCDate();
    const ini = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), 1));
    const iniAnt = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() - 1, 1));
    const ultAnt = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), 0)).getUTCDate();
    const fimAnt = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() - 1, Math.min(dia, ultAnt)));
    return { hoje, atual: { startDate: ymd(ini), endDate: ymd(hoje), name: 'atual' }, ant: { startDate: ymd(iniAnt), endDate: ymd(fimAnt), name: 'ant' } };
  }
  const n = [7, 30, 90].includes(Number(periodo)) ? Number(periodo) : 30;
  return {
    hoje,
    atual: { startDate: ymd(menos(hoje, n - 1)), endDate: ymd(hoje), name: 'atual' },
    ant: { startDate: ymd(menos(hoje, 2 * n - 1)), endDate: ymd(menos(hoje, n)), name: 'ant' },
  };
}

// ---------- filtros do GA4 ----------
const evento = (nome) => ({ filter: { fieldName: 'eventName', stringFilter: { matchType: 'EXACT', value: nome } } });
const eventos = (nomes) => ({ filter: { fieldName: 'eventName', inListFilter: { values: nomes } } });
const dims = (...n) => n.map((name) => ({ name }));
const mets = (...n) => n.map((name) => ({ name }));
const desc = (metrica) => [{ metric: { metricName: metrica }, desc: true }];

// separa linhas de relatórios com dois períodos (o GA4 acrescenta a dimensão do período no fim)
function porPeriodo(rel) {
  const out = { atual: [], ant: [] };
  for (const l of linhas(rel)) {
    const p = l.dims[l.dims.length - 1];
    (out[p] || out.atual).push({ dims: l.dims.slice(0, -1), mets: l.mets });
  }
  return out;
}

// ---------- site ----------
async function dadosSite(P) {
  const ini200 = ymd(menos(P.hoje, DIAS_SERIE - 1));
  const fim = ymd(P.hoje);
  const [serieUsuarios, serieEventos, kpis, kpiEventos, origem] = await ga4Lote([
    { dateRanges: [{ startDate: ini200, endDate: fim }], dimensions: dims('date'), metrics: mets('activeUsers'), limit: 400 },
    { dateRanges: [{ startDate: ini200, endDate: fim }], dimensions: dims('date', 'eventName'), metrics: mets('eventCount'), dimensionFilter: eventos(['generate_lead', 'cta_click']), limit: 1000 },
    { dateRanges: [P.atual, P.ant], metrics: mets('activeUsers', 'sessions', 'userEngagementDuration') },
    { dateRanges: [P.atual, P.ant], dimensions: dims('eventName'), metrics: mets('eventCount'), dimensionFilter: eventos(['generate_lead', 'cta_click']) },
    { dateRanges: [P.atual], dimensions: dims('sessionDefaultChannelGroup'), metrics: mets('activeUsers'), orderBys: desc('activeUsers'), limit: 6 },
  ]);

  // séries diárias alinhadas aos últimos 200 dias
  const chaves = Array.from({ length: DIAS_SERIE }, (_, k) => ymd(menos(P.hoje, DIAS_SERIE - 1 - k)).replace(/-/g, ''));
  const idx = Object.fromEntries(chaves.map((c, k) => [c, k]));
  const serie = { visitas: Array(DIAS_SERIE).fill(0), leads: Array(DIAS_SERIE).fill(0), cta: Array(DIAS_SERIE).fill(0) };
  for (const l of linhas(serieUsuarios)) if (idx[l.dims[0]] !== undefined) serie.visitas[idx[l.dims[0]]] = l.mets[0];
  for (const l of linhas(serieEventos)) {
    const k = idx[l.dims[0]];
    if (k === undefined) continue;
    if (l.dims[1] === 'generate_lead') serie.leads[k] = l.mets[0];
    if (l.dims[1] === 'cta_click') serie.cta[k] = l.mets[0];
  }

  const k = porPeriodo(kpis);
  const ev = porPeriodo(kpiEventos);
  const resumo = (p) => {
    const m = (k[p][0] && k[p][0].mets) || [0, 0, 0];
    const e = (nome) => (ev[p].find((x) => x.dims[0] === nome) || { mets: [0] }).mets[0];
    return { usuarios: m[0], sessoes: m[1], engajamento: m[2], leads: e('generate_lead'), cta: e('cta_click') };
  };

  const origemLinhas = linhas(origem);
  const totalOrigem = origemLinhas.reduce((s, l) => s + l.mets[0], 0) || 1;
  const NOMES = { 'Organic Search': 'Google e buscadores', Direct: 'Direto', 'Organic Social': 'Redes sociais', Referral: 'Outros sites', Unassigned: 'Não identificado', Email: 'E-mail', 'Paid Search': 'Busca paga', 'Paid Social': 'Social pago' };

  return {
    serie,
    atual: resumo('atual'),
    ant: resumo('ant'),
    origem: origemLinhas.map((l) => [NOMES[l.dims[0]] || l.dims[0], Math.round((l.mets[0] / totalOrigem) * 100)]),
  };
}

async function dadosPaginas(P) {
  const doInstagram = { filter: { fieldName: 'sessionSource', stringFilter: { matchType: 'CONTAINS', value: 'instagram', caseSensitive: false } } };
  const [paginas, igUsuarios, igLeads] = await ga4Lote([
    { dateRanges: [P.atual], dimensions: dims('pagePath'), metrics: mets('screenPageViews'), orderBys: desc('screenPageViews'), limit: 6 },
    { dateRanges: [P.atual], metrics: mets('activeUsers'), dimensionFilter: doInstagram },
    { dateRanges: [P.atual], metrics: mets('eventCount'), dimensionFilter: { andGroup: { expressions: [evento('generate_lead'), doInstagram] } } },
  ]);
  const primeiro = (rel) => { const l = linhas(rel)[0]; return l ? l.mets[0] : 0; };
  const pagLinhas = linhas(paginas);
  const totalPag = pagLinhas.reduce((s, l) => s + l.mets[0], 0) || 1;
  return {
    vindosDoInstagram: { usuarios: primeiro(igUsuarios), leads: primeiro(igLeads) },
    paginas: pagLinhas.map((l) => [l.dims[0], Math.round((l.mets[0] / totalPag) * 100)]),
  };
}

async function dadosAgora() {
  const [total, telas] = await Promise.all([
    ga4TempoReal({ metrics: mets('activeUsers') }),
    ga4TempoReal({ dimensions: dims('unifiedScreenName'), metrics: mets('activeUsers'), orderBys: desc('activeUsers'), limit: 5 }),
  ]);
  return {
    usuarios: Number((total.rows && total.rows[0] && total.rows[0].metricValues[0].value) || 0),
    paginas: linhas(telas).map((l) => [l.dims[0], l.mets[0]]),
  };
}

async function dadosReferencias(P) {
  const [ref] = await ga4Lote([{
    dateRanges: [{ startDate: ymd(menos(P.hoje, 89)), endDate: ymd(P.hoje) }],
    dimensions: dims('sessionSource'),
    metrics: mets('sessions'),
    dimensionFilter: { filter: { fieldName: 'sessionDefaultChannelGroup', stringFilter: { matchType: 'EXACT', value: 'Referral' } } },
    orderBys: desc('sessions'),
    limit: 50,
  }]);
  return linhas(ref).map((l) => [l.dims[0], l.mets[0]]);
}

async function dadosBuscas(P) {
  // o Search Console tem 2 a 3 dias de atraso; usa o mesmo período do painel
  const [top, marca1, marca2] = await Promise.all([
    searchConsole({ startDate: P.atual.startDate, endDate: P.atual.endDate, dimensions: ['query'], rowLimit: 8 }),
    searchConsole({ startDate: ymd(menos(P.hoje, 89)), endDate: ymd(P.hoje), dimensionFilterGroups: [{ filters: [{ dimension: 'query', operator: 'contains', expression: 'sturmer' }] }] }),
    searchConsole({ startDate: ymd(menos(P.hoje, 89)), endDate: ymd(P.hoje), dimensionFilterGroups: [{ filters: [{ dimension: 'query', operator: 'contains', expression: 'jacir' }] }] }),
  ]);
  const tot = (r) => (r.rows && r.rows[0]) || { clicks: 0, impressions: 0 };
  return {
    top: (top.rows || []).map((r) => [r.keys[0], r.clicks, r.impressions, r.position]),
    marca90: { impressoes: tot(marca1).impressions + tot(marca2).impressions, cliques: tot(marca1).clicks + tot(marca2).clicks },
  };
}


// ---------- site: funil, rolagem, serviços, entrada, dispositivo, estados e IAs ----------
// fontes de IA (ChatGPT, Perplexity, Gemini, Claude, Copilot e outras) pelo domínio que mandou a visita
const REGEX_IA = 'chatgpt|openai|perplexity|gemini|bard\\.google|claude|anthropic|copilot|deepseek|grok|meta\\.ai|mistral|you\\.com|phind|poe\\.com';
async function emLotes(lista) {
  const saida = [];
  for (let k = 0; k < lista.length; k += 5) saida.push(...(await ga4Lote(lista.slice(k, k + 5))));
  return saida;
}
async function dadosSiteMais(P) {
  let disp = new Set();
  try { disp = await ga4Dimensoes(); } catch { /* segue só com o padrão */ }
  const tem = (d) => disp.has(`customEvent:${d}`);
  const e = (...x) => ({ andGroup: { expressions: x } });
  const naHome = { filter: { fieldName: 'pagePath', inListFilter: { values: ['/', '/en/'] } } };
  const pedidos = [
    ['eventos', { dateRanges: [P.atual, P.ant], dimensions: dims('eventName'), metrics: mets('eventCount', 'activeUsers'), dimensionFilter: eventos(['formulario_inicio', 'formulario_envio', 'generate_lead', 'indicador_servico', 'indicador_contato', 'servico_click', 'faq_abrir', 'cta_click']) }],
    ['entrada', { dateRanges: [P.atual], dimensions: dims('landingPage'), metrics: mets('sessions', 'keyEvents'), orderBys: desc('sessions'), limit: 10 }],
    ['dispositivo', { dateRanges: [P.atual], dimensions: dims('deviceCategory'), metrics: mets('activeUsers') }],
    ['estados', { dateRanges: [P.atual], dimensions: dims('country', 'region'), metrics: mets('activeUsers'), orderBys: desc('activeUsers'), limit: 10 }],
    ['novos', { dateRanges: [P.atual], dimensions: dims('newVsReturning'), metrics: mets('activeUsers') }],
    ['ias', { dateRanges: [P.atual, P.ant], dimensions: dims('sessionSource'), metrics: mets('sessions', 'keyEvents'), dimensionFilter: { filter: { fieldName: 'sessionSource', stringFilter: { matchType: 'PARTIAL_REGEXP', value: REGEX_IA, caseSensitive: false } } }, limit: 50 }],
    ['contato', { dateRanges: [P.atual, P.ant], metrics: mets('activeUsers'), dimensionFilter: { filter: { fieldName: 'pagePath', inListFilter: { values: ['/contato/', '/en/contact/'] } } } }],
    ['home', { dateRanges: [P.atual], metrics: mets('activeUsers'), dimensionFilter: naHome }],
  ];
  if (tem('secao') && tem('secao_posicao')) pedidos.push(['secoes', { dateRanges: [P.atual], dimensions: dims('customEvent:secao_posicao', 'customEvent:secao'), metrics: mets('activeUsers'), dimensionFilter: e(evento('secao_visualizada'), naHome), limit: 80 }]);
  if (tem('servico')) {
    pedidos.push(['servicos', { dateRanges: [P.atual], dimensions: dims('customEvent:servico'), metrics: mets('eventCount'), dimensionFilter: evento('servico_click'), limit: 20 }]);
    pedidos.push(['indicador', { dateRanges: [P.atual], dimensions: dims('customEvent:servico'), metrics: mets('eventCount'), dimensionFilter: evento('indicador_servico'), limit: 20 }]);
  }
  if (tem('pergunta')) pedidos.push(['faq', { dateRanges: [P.atual], dimensions: dims('customEvent:pergunta'), metrics: mets('eventCount'), dimensionFilter: evento('faq_abrir'), orderBys: desc('eventCount'), limit: 10 }]);
  const rel = await emLotes(pedidos.map((x) => x[1]));
  const R = Object.fromEntries(pedidos.map(([k], idx) => [k, rel[idx]]));
  const ev = porPeriodo(R.eventos);
  const evento_ = (p, nome, m = 0) => ((ev[p].find((x) => x.dims[0] === nome) || { mets: [0, 0] }).mets[m]);
  const funil = (p) => ({
    contato: (porPeriodo(R.contato)[p][0] || { mets: [0] }).mets[0],
    inicio: evento_(p, 'formulario_inicio', 1), envio: evento_(p, 'formulario_envio', 1), lead: evento_(p, 'generate_lead'),
  });
  const ias = porPeriodo(R.ias);
  const somaIa = (p, m) => ias[p].reduce((t, l) => t + l.mets[m], 0);
  const secoes = {};
  for (const l of linhas(R.secoes)) { const pos = Number(l.dims[0]); if (!pos) continue; const s0 = secoes[pos] || (secoes[pos] = { pos, nome: l.dims[1], usuarios: 0 }); s0.usuarios += l.mets[0]; }
  return {
    funil: { atual: funil('atual'), ant: funil('ant') },
    indicador: { usos: evento_('atual', 'indicador_servico'), usosAnt: evento_('ant', 'indicador_servico'), contato: evento_('atual', 'indicador_contato'), servicos: linhas(R.indicador).map((l) => [l.dims[0], l.mets[0]]) },
    servicos: linhas(R.servicos).map((l) => [l.dims[0], l.mets[0]]),
    faq: linhas(R.faq).map((l) => [l.dims[0], l.mets[0]]),
    faqTotal: evento_('atual', 'faq_abrir'),
    entrada: linhas(R.entrada).map((l) => [l.dims[0], l.mets[0], l.mets[1]]),
    dispositivo: linhas(R.dispositivo).map((l) => [l.dims[0], l.mets[0]]),
    estados: linhas(R.estados).map((l) => [l.dims[0], l.dims[1], l.mets[0]]),
    novos: linhas(R.novos).map((l) => [l.dims[0], l.mets[0]]),
    homeUsuarios: (linhas(R.home)[0] || { mets: [0] }).mets[0],
    secoes: Object.values(secoes).sort((a, b) => a.pos - b.pos),
    temSecoes: Boolean(R.secoes),
    ias: { fontes: ias.atual.map((l) => [l.dims[0], l.mets[0], l.mets[1]]).sort((a, b) => b[1] - a[1]), sessoes: somaIa('atual', 0), sessoesAnt: somaIa('ant', 0), leads: somaIa('atual', 1) },
  };
}

// ---------- SEO: tendência, marca x descoberta, buscas "quase lá" e páginas ----------
const REGEX_MARCA = 'sturmer|jacir';
async function dadosSeo(P) {
  const ini = ymd(menos(P.hoje, DIAS_SERIE - 1)), fim = ymd(P.hoje);
  const marca = (op) => [{ filters: [{ dimension: 'query', operator: op, expression: REGEX_MARCA }] }];
  const per = (x) => ({ startDate: x.startDate, endDate: x.endDate });
  const [serie, serieMarca, totA, totP, marA, marP, consultas, paginas, paginas90] = await Promise.all([
    searchConsole({ startDate: ini, endDate: fim, dimensions: ['date'], rowLimit: 500 }),
    searchConsole({ startDate: ini, endDate: fim, dimensions: ['date'], dimensionFilterGroups: marca('includingRegex'), rowLimit: 500 }),
    searchConsole(per(P.atual)), searchConsole(per(P.ant)),
    searchConsole({ ...per(P.atual), dimensionFilterGroups: marca('includingRegex') }), searchConsole({ ...per(P.ant), dimensionFilterGroups: marca('includingRegex') }),
    searchConsole({ ...per(P.atual), dimensions: ['query', 'page'], rowLimit: 500 }),
    searchConsole({ ...per(P.atual), dimensions: ['page'], rowLimit: 25 }),
    searchConsole({ startDate: ymd(menos(P.hoje, 89)), endDate: fim, dimensions: ['page'], rowLimit: 1000 }),
  ]);
  const dias = Array.from({ length: DIAS_SERIE }, (_, k) => ymd(menos(P.hoje, DIAS_SERIE - 1 - k)));
  const alinhar = (rel, campo) => { const m = Object.fromEntries((rel.rows || []).map((r) => [r.keys[0], r[campo]])); return dias.map((d) => m[d] || 0); };
  const tot = (r) => { const x = (r.rows && r.rows[0]) || {}; return { cliques: x.clicks || 0, impressoes: x.impressions || 0, ctr: (x.ctr || 0) * 100, posicao: x.position || 0 }; };
  const ehMarca = (q) => new RegExp(REGEX_MARCA, 'i').test(q);
  const quase = (consultas.rows || [])
    .filter((r) => !ehMarca(r.keys[0]) && r.position >= 7.5 && r.position <= 20.5)
    .sort((a, b) => b.impressions - a.impressions).slice(0, 12)
    .map((r) => [r.keys[0], r.keys[1], r.impressions, r.clicks, r.position]);
  const descoberta = {};
  for (const r of consultas.rows || []) {
    if (ehMarca(r.keys[0])) continue;
    const q = descoberta[r.keys[0]] || (descoberta[r.keys[0]] = { q: r.keys[0], c: 0, i: 0, pp: 0 });
    q.c += r.clicks; q.i += r.impressions; q.pp += r.position * r.impressions;
  }
  return {
    serie: { seoCliques: alinhar(serie, 'clicks'), seoImpressoes: alinhar(serie, 'impressions'), seoMarca: alinhar(serieMarca, 'impressions') },
    atual: tot(totA), ant: tot(totP), marca: tot(marA), marcaAnt: tot(marP),
    quaseLa: quase,
    descoberta: Object.values(descoberta).sort((a, b) => b.i - a.i).slice(0, 12).map((x) => [x.q, x.c, x.i, x.i ? x.pp / x.i : 0]),
    paginas: (paginas.rows || []).map((r) => [r.keys[0], r.clicks, r.impressions, r.ctr * 100, r.position]),
    paginasComImpressao: (paginas90.rows || []).length,
  };
}

async function tentar(fn, erros, chave) {
  try { return await fn(); } catch (e) { erros[chave] = String(e.message || e); return null; }
}

export default async (req) => {
  if (!(await sessaoValida(req))) return json({ erro: 'sem_sessao' }, 401);

  const url = new URL(req.url);
  const periodo = url.searchParams.get('periodo') || '30';
  const conexoes = {
    ga4: Boolean(env('GA4_PROPERTY_ID') && env('GOOGLE_SERVICE_ACCOUNT_JSON')),
    searchConsole: Boolean(env('GOOGLE_SERVICE_ACCOUNT_JSON')),
    instagram: false,
    instagramApp: Boolean(env('META_APP_ID') && env('META_APP_SECRET') && env('META_CONFIG_ID')),
    alerts: Boolean(env('ALERTS_FEED_URLS')),
  };

  const chaveCache = `${periodo}`;
  const emCache = cache.get(chaveCache);
  const agoraSo = url.searchParams.get('so') === 'agora';

  if (agoraSo) {
    const erros = {};
    const agora = conexoes.ga4 ? await tentar(dadosAgora, erros, 'agora') : null;
    return json({ agora, erros });
  }
  // o cache guarda só Google (GA4 e Search Console); Instagram e Presença são lidos do Blobs a cada pedido
  const comInstagram = async (base) => {
    const erros = { ...(base.erros || {}) };
    const conexoesAgora = { ...base.conexoes };
    const ig = await tentar(() => dadosInstagram(periodo, DIAS_SERIE), erros, 'instagram');
    if (ig) conexoesAgora.instagram = Boolean(ig.conectado && ig.perfil);
    await tentar(coletarSeVelho, erros, 'alerts');
    const [presenca, crm, linkedin, referencias] = await Promise.all([
      tentar(dadosPresenca, erros, 'presenca'),
      tentar(dadosCrm, erros, 'crm'),
      tentar(() => dadosLinkedin(DIAS_SERIE), erros, 'linkedin'),
      tentar(dadosReferenciasIg, erros, 'referencias_ig'),
    ]);
    if (linkedin) conexoesAgora.linkedin = linkedin.temDados;
    return { ...base, conexoes: conexoesAgora, erros, instagram: ig || undefined, presenca: presenca || undefined, crm: crm || undefined, linkedin: linkedin || undefined, referenciasIg: referencias || undefined };
  };
  if (emCache && Date.now() - emCache.em < (emCache.comErro ? 60 * 1000 : CACHE_MS) && url.searchParams.get('novo') !== '1') return json(await comInstagram(emCache.dados));

  const P = periodos(periodo);
  const erros = {};
  const saida = { conexoes, periodo, geradoEm: new Date().toISOString(), hoje: ymd(P.hoje), diasSerie: DIAS_SERIE, erros };

  const tarefas = [];
  const avisosBlog = {};
  if (conexoes.ga4) {
    tarefas.push(tentar(() => dadosSite(P), erros, 'ga4').then((v) => { if (v) saida.site = v; }));
    tarefas.push(tentar(() => dadosPaginas(P), erros, 'paginas').then((v) => { if (v) { saida.paginas = v.paginas; saida.vindosDoInstagram = v.vindosDoInstagram; } }));
    tarefas.push(tentar(() => dadosBlog(P, DIAS_SERIE, avisosBlog), erros, 'blog').then((v) => { if (v) saida.blog = v; }));
    tarefas.push(tentar(dadosAgora, erros, 'agora').then((v) => { if (v) saida.agora = v; }));
    tarefas.push(tentar(() => dadosReferencias(P), erros, 'referencias').then((v) => { if (v) saida.referencias = v; }));
    tarefas.push(tentar(() => dadosSiteMais(P), erros, 'site_detalhes').then((v) => { if (v) saida.siteMais = v; }));
  }
  if (conexoes.searchConsole) {
    tarefas.push(tentar(() => dadosBuscas(P), erros, 'searchConsole').then((v) => { if (v) saida.buscas = v; }));
    tarefas.push(tentar(() => dadosSeo(P), erros, 'seo').then((v) => { if (v) saida.seo = v; }));
  }
  await Promise.all(tarefas);

  if (saida.blog && Object.keys(avisosBlog).length) saida.blog.avisos = avisosBlog;
  saida.demo = !saida.site;
  cache.set(chaveCache, { em: Date.now(), dados: saida, comErro: Object.keys(erros).length > 0 });
  return json(await comInstagram(saida));
};

export const config = { path: '/api/painel/dados' };
